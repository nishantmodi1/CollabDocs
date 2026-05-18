import { useNavigate } from "react-router-dom"
import api from "../../services/api"
import { useAuthStore } from "../../store/authStore"


const ProfilePage = () => {
  const navigate = useNavigate()
  const { user, logout } = useAuthStore()

  const handleLogout = async() => {
    try {
      await api.post('/auth/logout')
    } catch (error) {
      // even if API fails, clear local state
    } finally {
      logout()
      navigate('/login')
    }
  }

  // get initials for avatar
  const initials = user?.name.split(' ').map(name => name[0]).join('').toUpperCase()
  
  return (
    <div className="min-h-screen bg-gray-950 flex items-center justify-center px-4">
      <div className="w-full max-w-md">

        {/* Card */}
        <div className="bg-gray-900 border border-gray-800 rounded-2xl p-8">

          {/* Avatar */}
          <div className="flex flex-col items-center mb-8">
            <div className="w-20 h-20 rounded-full bg-blue-600 flex items-center justify-center mb-4">
              <span className="text-2xl font-bold text-white">{initials}</span>
            </div>
            <h2 className="text-2xl font-bold text-white">{user?.name}</h2>
            <p className="text-gray-400 mt-1">{user?.email}</p>
          </div>

          {/* Info */}
          <div className="space-y-3 mb-8">

            <div className="flex justify-between items-center px-4 py-3 bg-gray-800 rounded-lg">
              <span className="text-gray-400 text-sm">Full Name</span>
              <span className="text-white font-medium">{user?.name}</span>
            </div>

            <div className="flex justify-between items-center px-4 py-3 bg-gray-800 rounded-lg">
              <span className="text-gray-400 text-sm">Email</span>
              <span className="text-white font-medium">{user?.email}</span>
            </div>

            <div className="flex justify-between items-center px-4 py-3 bg-gray-800 rounded-lg">
              <span className="text-gray-400 text-sm">User ID</span>
              <span className="text-white font-medium text-xs font-mono">
                {user?.id?.slice(-8)}...
              </span>
            </div>

          </div>

          {/* Logout button */}
          <button
            onClick={() => navigate('/dashboard')}
            className="w-full py-3 bg-red-600/20 hover:bg-red-600/30 border border-red-500/30
                       text-red-400 font-semibold rounded-lg
                       transition-colors duration-200"
          >
            Close
          </button>
          <button
            onClick={handleLogout}
            className="w-full py-3 bg-red-600/20 hover:bg-red-600/30 border border-red-500/30
                       text-red-400 font-semibold rounded-lg
                       transition-colors duration-200"
          >
            Sign out
          </button>

        </div>
      </div>
    </div>
  )
}

export default ProfilePage