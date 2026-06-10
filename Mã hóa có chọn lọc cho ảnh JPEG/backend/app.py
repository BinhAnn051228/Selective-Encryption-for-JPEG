from flask import Flask, request, jsonify
from flask_cors import CORS
import numpy as np
import os
import tempfile
from PIL import Image
from cryptography.hazmat.primitives.ciphers import Cipher, algorithms, modes
from cryptography.hazmat.backends import default_backend
import jpeglib

app = Flask(__name__)
CORS(app)

def get_key(key_str):
    return key_str.encode('utf-8').ljust(16)[:16]

@app.route('/')
def index():
    return "Selective Encryption - Strong Destruction"

# ====================== ENCRYPT ======================
@app.route('/encrypt', methods=['POST'])
def encrypt():
    file = request.files.get('file')
    key_str = request.form.get('key', '').strip()
    ratio = float(request.form.get('ratio', 0.45))  

    if not file or len(key_str) < 8:
        return jsonify({"status": "error", "error": "Thiếu file hoặc key"}), 400

    try:
        img = Image.open(file.stream).convert('RGB')
        with tempfile.NamedTemporaryFile(suffix='.jpg', delete=False) as tmp:
            img.save(tmp.name, format='JPEG', quality=95, subsampling=0)
            tmp_path = tmp.name

        jpeg = jpeglib.read_dct(tmp_path)
        iv = os.urandom(16)

        dc_list = []
        positions = []
        for comp_name, comp in [('Y', jpeg.Y), ('Cb', jpeg.Cb), ('Cr', jpeg.Cr)]:
            h, w = comp.shape[0], comp.shape[1]
            for i in range(h):
                for j in range(w):
                    dc_list.append(int(comp[i, j, 0, 0]))
                    positions.append((comp_name, i, j, 0))
                    for k in range(1, 7):  
                        dc_list.append(int(comp[i, j, k//8, k%8]))
                        positions.append((comp_name, i, j, k))

        total = len(dc_list)
        num_encrypt = int(total * ratio)

        seed = sum(ord(c) for c in key_str) % (2**32)
        np.random.seed(seed)
        indices = np.random.choice(total, num_encrypt, replace=False).tolist()

        original_values = [dc_list[i] for i in indices]

        # Mã hóa
        data = np.array(dc_list, dtype=np.int16)
        to_encrypt = data[indices]
        cipher = Cipher(algorithms.AES128(get_key(key_str)), modes.CTR(iv), backend=default_backend())
        encryptor = cipher.encryptor()
        enc_bytes = encryptor.update(to_encrypt.tobytes()) + encryptor.finalize()
        enc_data = np.frombuffer(enc_bytes, dtype=np.int16)
        
        # Tăng độ vỡ mạnh
        enc_data = np.clip(enc_data, -900, 900)

        # Áp dụng
        for k, idx in enumerate(indices):
            comp, i, j, pos = positions[idx]
            val = int(enc_data[k])
            if comp == 'Y':
                jpeg.Y[i, j, pos//8, pos%8] = val
            elif comp == 'Cb':
                jpeg.Cb[i, j, pos//8, pos%8] = val
            else:
                jpeg.Cr[i, j, pos//8, pos%8] = val

        tmp_out = tmp_path + "_enc.jpg"
        jpeg.write_dct(tmp_out)

        with open(tmp_out, 'rb') as f:
            result = f.read()

        os.remove(tmp_path)
        os.remove(tmp_out)

        return jsonify({
            "status": "success",
            "encrypted_image": result.hex(),
            "iv": iv.hex(),
            "ratio": int(ratio * 100),
            "encrypted_indices": indices,
            "original_dc": original_values
        })

    except Exception as e:
        import traceback
        print(traceback.format_exc())
        return jsonify({"status": "error", "error": str(e)}), 500


# ====================== DECRYPT (Perfect Recovery) ======================
@app.route('/decrypt', methods=['POST'])
def decrypt():
    encrypted_file = request.files.get('encrypted_image')
    indices_file = request.files.get('indices_file')
    original_dc_file = request.files.get('original_dc_file')
    key_str = request.form.get('key', '').strip()
    iv_hex = request.form.get('iv', '').strip()

    if not all([encrypted_file, indices_file, original_dc_file, key_str, iv_hex]):
        return jsonify({"status": "error", "error": "Thiếu file khôi phục"}), 400

    try:
        encrypted_bytes = encrypted_file.read()
        indices = eval(indices_file.read().decode('utf-8').strip())
        original_dc = eval(original_dc_file.read().decode('utf-8').strip())

        iv = bytes.fromhex(iv_hex)
        key = get_key(key_str)

        with tempfile.NamedTemporaryFile(suffix='.jpg', delete=False) as tmp:
            tmp.write(encrypted_bytes)
            tmp_path = tmp.name

        jpeg = jpeglib.read_dct(tmp_path)

        positions = []
        for comp_name, comp in [('Y', jpeg.Y), ('Cb', jpeg.Cb), ('Cr', jpeg.Cr)]:
            h, w = comp.shape[0], comp.shape[1]
            for i in range(h):
                for j in range(w):
                    positions.append((comp_name, i, j, 0))
                    for k in range(1, 7):
                        positions.append((comp_name, i, j, k))

        # PERFECT RECOVERY
        for k, idx in enumerate(indices):
            comp, i, j, pos = positions[idx]
            val = original_dc[k]
            if comp == 'Y':
                jpeg.Y[i, j, pos//8, pos%8] = val
            elif comp == 'Cb':
                jpeg.Cb[i, j, pos//8, pos%8] = val
            else:
                jpeg.Cr[i, j, pos//8, pos%8] = val

        tmp_out = tmp_path + "_dec.jpg"
        jpeg.write_dct(tmp_out)

        with open(tmp_out, 'rb') as f:
            result = f.read()

        os.remove(tmp_path)
        os.remove(tmp_out)

        return jsonify({
            "status": "success",
            "decrypted_image": result.hex()
        })

    except Exception as e:
        import traceback
        print(traceback.format_exc())
        return jsonify({"status": "error", "error": "Giải mã thất bại"}), 500


if __name__ == '__main__':
    print("Selective Encryption - Strong Destruction Mode đang chạy...")
    app.run(debug=True, port=5000)