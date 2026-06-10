export default function HomePage({ setCurrentPage }) {
  return (
    <div className="min-h-screen flex items-center justify-center px-6">
      <div className="text-center max-w-3xl">
        <div className="mb-8 flex justify-center">
          <div className="text-8xl">🔒</div>
        </div>
        
        <h1 className="text-7xl font-bold bg-gradient-to-r from-cyan-300 via-purple-400 to-pink-400 bg-clip-text text-transparent mb-6 tracking-tight">
          Selective Encryption
        </h1>
        
        <p className="text-2xl text-gray-300 mb-16 leading-relaxed">
          Mã hóa chọn lọc ảnh JPEG<br />
          Bảo vệ an ninh đa phương tiện
        </p>

        <div className="flex flex-col md:flex-row gap-6 justify-center">
          <button 
            onClick={() => setCurrentPage('encrypt')}
            className="btn btn-primary btn-lg text-xl px-14 py-4 rounded-2xl shadow-2xl hover:scale-105 transition-all duration-300 flex items-center gap-3"
          >
            🔐 MÃ HÓA ẢNH
          </button>
          
          <button 
            onClick={() => setCurrentPage('decrypt')}
            className="btn btn-secondary btn-lg text-xl px-14 py-4 rounded-2xl shadow-2xl hover:scale-105 transition-all duration-300 flex items-center gap-3"
          >
            🔓 GIẢI MÃ ẢNH
          </button>
        </div>

        <p className="mt-20 text-sm text-gray-500">
          Đồ án An ninh Đa phương tiện - Nhóm 4 • 2026
        </p>
      </div>
    </div>
  )
}