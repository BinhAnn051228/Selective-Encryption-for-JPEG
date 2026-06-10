import { useState } from 'react'

export default function EncryptPage({ setCurrentPage }) {
  const [file, setFile] = useState(null)
  const [key, setKey] = useState('')
  const [ratio, setRatio] = useState(35)        // ← Đổi mặc định thành 70%
  const [isLoading, setIsLoading] = useState(false)
  const [originalUrl, setOriginalUrl] = useState(null)
  const [encryptedUrl, setEncryptedUrl] = useState(null)
  const [iv, setIv] = useState('')
  const [indices, setIndices] = useState([])
  const [originalDc, setOriginalDc] = useState([])

  const handleEncrypt = async () => {
    if (!file) return alert("Vui lòng chọn ảnh!")
    if (key.length < 8) return alert("Khóa phải có ít nhất 8 ký tự!")

    setIsLoading(true)
    setEncryptedUrl(null)
    setIv('')
    setIndices([])
    setOriginalDc([])

    const formData = new FormData()
    formData.append('file', file)
    formData.append('key', key)
    formData.append('ratio', (ratio / 100).toFixed(2))

    try {
      const res = await fetch('http://127.0.0.1:5000/encrypt', {
        method: 'POST',
        body: formData
      })

      const data = await res.json()

      if (data.status === "success") {
        const byteArray = new Uint8Array(
          data.encrypted_image.match(/.{1,2}/g).map(byte => parseInt(byte, 16))
        )
        const blob = new Blob([byteArray], { type: 'image/jpeg' })
        const url = URL.createObjectURL(blob)

        setEncryptedUrl(url)
        setIv(data.iv)
        setIndices(data.encrypted_indices || [])
        setOriginalDc(data.original_dc || [])
        setOriginalUrl(URL.createObjectURL(file))
      } else {
        alert(data.error || "Mã hóa thất bại")
      }
    } catch (err) {
      console.error(err)
      alert("Lỗi kết nối server")
    } finally {
      setIsLoading(false)
    }
  }

  const downloadEncrypted = () => {
    if (!encryptedUrl || !iv) return

    const originalName = file ? file.name.replace('.jpg', '') : "anh_goc"

    // 1. Tải ảnh đã mã hóa
    const a = document.createElement('a')
    a.href = encryptedUrl
    a.download = 'anh_da_ma_hoa.jpg'
    a.click()

    // 2. File thông tin khôi phục
    const now = new Date()
    const timeStr = now.getFullYear() + '-' + 
                    String(now.getMonth()+1).padStart(2,'0') + '-' + 
                    String(now.getDate()).padStart(2,'0') + ' ' + 
                    String(now.getHours()).padStart(2,'0') + ':' + 
                    String(now.getMinutes()).padStart(2,'0') + ':' + 
                    String(now.getSeconds()).padStart(2,'0')

    const txtContent = `=== THÔNG TIN KHÔI PHỤC ===
Tên ảnh gốc       : ${originalName}.jpg
Thời gian mã hóa  : ${timeStr}
Tỷ lệ mã hóa      : ${ratio}%
Key bí mật        : ${key}
IV                : ${iv}

Các file cần khi giải mã:
- indices_${originalName}.txt
- original_dc_${originalName}.txt
`

    const txtBlob = new Blob([txtContent], { type: 'text/plain' })
    const b = document.createElement('a')
    b.href = URL.createObjectURL(txtBlob)
    b.download = `khoi_phuc_${originalName}.txt`
    b.click()

    // 3. File indices
    const indicesBlob = new Blob([JSON.stringify(indices)], { type: 'text/plain' })
    const c = document.createElement('a')
    c.href = URL.createObjectURL(indicesBlob)
    c.download = `indices_${originalName}.txt`
    c.click()

    // 4. File original_dc
    const originalDcBlob = new Blob([JSON.stringify(originalDc)], { type: 'text/plain' })
    const d = document.createElement('a')
    d.href = URL.createObjectURL(originalDcBlob)
    d.download = `original_dc_${originalName}.txt`
    d.click()
  }

  return (
    <div className="encrypt-page">
      <button onClick={() => setCurrentPage('home')} className="back-button">
        ← Trang chủ
      </button>

      <div className="container">
        <div className="text-center mb-10">
          <h1>🔐 Mã Hóa Ảnh</h1>
          <p>Chọn ảnh JPEG và nhập khóa bí mật</p>
        </div>

        <div className="max-w-md mx-auto space-y-6">
          <input 
            type="file" 
            accept="image/jpeg" 
            onChange={(e) => setFile(e.target.files[0])}
            className="file-input file-input-bordered w-full"
          />
          
          <input 
            type="password" 
            placeholder="Nhập khóa bí mật (ít nhất 8 ký tự)" 
            value={key}
            onChange={(e) => setKey(e.target.value)}
            className="input input-bordered w-full"
          />

          <div>
            <label className="block text-sm font-medium mb-2 text-gray-300">
              Tỷ lệ mã hóa DC: <span className="text-cyan-400 font-bold">{ratio}%</span>
            </label>
            <input 
              type="range" 
              min="10" 
              max="85"           // ← Tăng giới hạn tối đa
              step="5"
              value={ratio}
              onChange={(e) => setRatio(Number(e.target.value))}
              className="w-full accent-cyan-400"
            />
          </div>

          <button 
            onClick={handleEncrypt}
            disabled={isLoading}
            className="btn btn-primary w-full text-xl py-4"
          >
            {isLoading ? "Đang mã hóa..." : "🔐 MÃ HÓA ẢNH"}
          </button>
        </div>

        {encryptedUrl && (
          <div className="images mt-12 grid md:grid-cols-2 gap-8">
            <div className="card">
              <h3 className="card-title text-cyan-300 mb-3">📷 Ảnh Gốc</h3>
              <img src={originalUrl} alt="original" className="rounded-2xl w-full" />
            </div>

            <div className="card">
              <h3 className="card-title text-pink-300 mb-3">
                🔒 Ảnh Đã Mã Hóa ({ratio}% DC)
              </h3>
              <img src={encryptedUrl} alt="encrypted" className="rounded-2xl w-full" />

              <button 
                onClick={downloadEncrypted}
                className="btn btn-success mt-6 w-full"
              >
                 Tải ảnh + 3 File khôi phục
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}