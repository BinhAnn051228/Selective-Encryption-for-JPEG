import { useState } from 'react'

export default function DecryptPage({ setCurrentPage }) {
  const [file, setFile] = useState(null)
  const [indicesFile, setIndicesFile] = useState(null)
  const [originalDcFile, setOriginalDcFile] = useState(null)  // File mới
  const [key, setKey] = useState('')
  const [iv, setIv] = useState('')
  const [isLoading, setIsLoading] = useState(false)
  const [decryptedUrl, setDecryptedUrl] = useState(null)
  const [encryptedUrl, setEncryptedUrl] = useState(null)

  const handleDecrypt = async () => {
    if (!file) return alert("Vui lòng chọn ảnh đã mã hóa!")
    if (!indicesFile) return alert("Vui lòng chọn file indices!")
    if (!originalDcFile) return alert("Vui lòng chọn file original_dc!")
    if (key.length < 8) return alert("Khóa phải có ít nhất 8 ký tự!")
    if (!iv) return alert("Vui lòng nhập IV!")

    setIsLoading(true)

    const formData = new FormData()
    formData.append('encrypted_image', file)
    formData.append('indices_file', indicesFile)
    formData.append('original_dc_file', originalDcFile)
    formData.append('key', key)
    formData.append('iv', iv)

    try {
      const res = await fetch('http://127.0.0.1:5000/decrypt', {
        method: 'POST',
        body: formData
      })

      const data = await res.json()

      if (data.status === "success") {
        const byteArray = new Uint8Array(
          data.decrypted_image.match(/.{1,2}/g).map(b => parseInt(b, 16))
        )
        const blob = new Blob([byteArray], { type: 'image/jpeg' })
        const url = URL.createObjectURL(blob)

        setDecryptedUrl(url)
        setEncryptedUrl(URL.createObjectURL(file))
      } else {
        alert(data.error || "Giải mã thất bại")
      }
    } catch (err) {
      console.error(err)
      alert("Lỗi kết nối server")
    } finally {
      setIsLoading(false)
    }
  }

  const downloadDecrypted = () => {
    const a = document.createElement('a')
    a.href = decryptedUrl
    a.download = 'anh_sau_giai_ma.jpg'
    a.click()
  }

  return (
    <div className="decrypt-page">
      <button onClick={() => setCurrentPage('home')} className="back-button">
        ← Trang chủ
      </button>

      <div className="container">
        <div className="text-center mb-10">
          <h1>🔓 Giải Mã Ảnh</h1>
          <p>Chọn ảnh + 2 file khôi phục</p>
        </div>

        <div className="max-w-md mx-auto space-y-6">
          <div>
            <label className="block text-sm font-medium mb-2 text-gray-300">Chọn ảnh đã mã hóa</label>
            <input type="file" accept="image/jpeg" onChange={(e) => setFile(e.target.files[0])} className="file-input file-input-bordered w-full" />
          </div>

          <div>
            <label className="block text-sm font-medium mb-2 text-gray-300">Chọn file indices (*.txt)</label>
            <input type="file" accept=".txt" onChange={(e) => setIndicesFile(e.target.files[0])} className="file-input file-input-bordered w-full" />
          </div>

          <div>
            <label className="block text-sm font-medium mb-2 text-gray-300">Chọn file original_dc (*.txt)</label>
            <input type="file" accept=".txt" onChange={(e) => setOriginalDcFile(e.target.files[0])} className="file-input file-input-bordered w-full" />
          </div>

          <div>
            <label className="block text-sm font-medium mb-2 text-gray-300">Khóa bí mật</label>
            <input type="password" placeholder="Nhập khóa bí mật" value={key} onChange={(e) => setKey(e.target.value)} className="input input-bordered w-full" />
          </div>

          <div>
            <label className="block text-sm font-medium mb-2 text-gray-300">IV (Hex)</label>
            <input type="text" placeholder="Nhập IV từ file khôi phục" value={iv} onChange={(e) => setIv(e.target.value)} className="input input-bordered w-full font-mono" />
          </div>

          <button 
            onClick={handleDecrypt}
            disabled={isLoading || !file || !indicesFile || !originalDcFile || !key || !iv}
            className="btn btn-success w-full text-xl py-4"
          >
            {isLoading ? "Đang giải mã..." : "🔓 GIẢI MÃ ẢNH"}
          </button>
        </div>

        {(encryptedUrl || decryptedUrl) && (
          <div className="images mt-12 grid md:grid-cols-2 gap-8">
            {encryptedUrl && (
              <div className="card">
                <h3 className="card-title text-pink-300 mb-3">🔒 Ảnh Đã Mã Hóa</h3>
                <img src={encryptedUrl} alt="encrypted" className="rounded-2xl w-full" />
              </div>
            )}

            {decryptedUrl && (
              <div className="card">
                <h3 className="card-title text-emerald-300 mb-3">🔓 Ảnh Sau Giải Mã</h3>
                <img src={decryptedUrl} alt="decrypted" className="rounded-2xl w-full" />
                <button onClick={downloadDecrypted} className="btn btn-primary mt-6 w-full">
                  📥 Tải ảnh sau giải mã
                </button>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  )
}