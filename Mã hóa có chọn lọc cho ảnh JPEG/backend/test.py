import time
import requests
import pandas as pd
import os
from pathlib import Path

# ====================== CẤU HÌNH ======================
SERVER_URL = "http://127.0.0.1:5000"
TEST_IMAGE_PATH = "test_image.jpg"
KEY = "12345678"
NUM_RUNS = 3
RATIOS = [20, 30, 40]

# =====================================================

def test_mode(mode_name, payload_data, run_num):
    print(f"   Chạy {mode_name} - Lần {run_num+1}/{NUM_RUNS}...")
    
    enc_path = f"temp_enc_{mode_name}_{run_num}.jpg"
    dec_path = f"temp_dec_{mode_name}_{run_num}.jpg"
    
    try:
        with open(TEST_IMAGE_PATH, 'rb') as f:
            start_time = time.time()
            response = requests.post(f"{SERVER_URL}/encrypt", files={'file': f}, data=payload_data)
            encrypt_time = time.time() - start_time

        if response.status_code != 200 or response.json().get('status') != 'success':
            print(f"   ❌ Lỗi {mode_name}")
            return None

        data_enc = response.json()
        
        with open(enc_path, 'wb') as f:
            f.write(bytes.fromhex(data_enc['encrypted_image']))
        
        start_time = time.time()
        with open(enc_path, 'rb') as enc_file:
            decrypt_files = {
                'encrypted_image': enc_file,
                'indices_file': ('indices.txt', str(data_enc.get('encrypted_indices', [])).encode()),
                'original_dc_file': ('original_dc.txt', str(data_enc.get('original_dc', [])).encode())
            }
            dec_response = requests.post(f"{SERVER_URL}/decrypt", 
                                       files=decrypt_files, 
                                       data={'key': KEY, 'iv': data_enc['iv']})
            decrypt_time = time.time() - start_time

        with open(dec_path, 'wb') as f:
            f.write(bytes.fromhex(dec_response.json()['decrypted_image']))
        
        total_time = encrypt_time + decrypt_time

        return {
            'Chế độ': mode_name,
            'Mã hóa (s)': round(encrypt_time, 3),
            'Giải mã (s)': round(decrypt_time, 3),
            'Tổng thời gian (s)': round(total_time, 3)
        }
        
    finally:
        for p in [enc_path, dec_path]:
            try:
                if os.path.exists(p):
                    os.remove(p)
            except:
                pass


# ====================== CHẠY TEST ======================
if __name__ == "__main__":
    print("=== SO SÁNH THỜI GIAN: SELECTIVE 20-40% vs FULL 100% ===\n")
    
    if not os.path.exists(TEST_IMAGE_PATH):
        print(f"❌ Không tìm thấy file {TEST_IMAGE_PATH}")
        exit()

    results = []
    
    for ratio in RATIOS:
        print(f"\n🔵 Đang test Selective {ratio}%...")
        for i in range(NUM_RUNS):
            payload = {'key': KEY, 'ratio': str(ratio/100)}
            result = test_mode(f"Selective {ratio}%", payload, i)
            if result:
                results.append(result)
    
    print("\n🔴 Đang test FULL 100% (DC + 14 AC)...")
    for i in range(NUM_RUNS):
        payload = {'key': KEY, 'mode': 'full'}
        result = test_mode("Full 100% (DC+14AC)", payload, i)
        if result:
            results.append(result)
    
    df = pd.DataFrame(results)
    
    # ====================== BẢNG ĐẸP ======================
    summary = df.groupby('Chế độ').mean().round(3)
    print("\n" + "="*100)
    print("              BẢNG SO SÁNH THỜI GIAN TRUNG BÌNH")
    print("="*100)
    print(summary[['Mã hóa (s)', 'Giải mã (s)', 'Tổng thời gian (s)']])
    
    # Kết luận
    print("\n" + "="*100)
    print("📊 KẾT LUẬN:")
    print("="*100)
    full_time = df[df['Chế độ'] == "Full 100% (DC+14AC)"]['Tổng thời gian (s)'].mean()
    
    for ratio in RATIOS:
        sel_time = df[df['Chế độ'] == f"Selective {ratio}%"]['Tổng thời gian (s)'].mean()
        faster = full_time - sel_time
        print(f"   ✅ Selective {ratio}% : {sel_time:.3f}s (nhanh hơn Full {faster:.3f}s)")
    
    print(f"   ❌ Full 100%         : {full_time:.3f}s (chậm nhất)")
    print("="*100)
    
    # Lưu file
    csv_name = f"so_sanh_20_30_40_vs_full_{Path(TEST_IMAGE_PATH).stem}.csv"
    df.to_csv(csv_name, index=False, encoding='utf-8')
    print(f"\n💾 Đã lưu kết quả vào: {csv_name}")
    print("\nHoàn thành!")