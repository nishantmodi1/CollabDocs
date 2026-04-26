import axios from "axios";
import { useAuthStore } from "../store/authStore";

// base axios instance
const api = axios.create({
  baseURL: 'http://localhost:7551/api',
  withCredentials: true, // <- sends httpOnly cookie with every request
})

// REQUEST intercepter - attach access token to every  request
api.interceptors.request.use((config) => {
  const token = useAuthStore.getState().accessToken

  if(token) {
    config.headers.Authorization = `Bearer ${token}`
  }
  return config
})

// RESPONSE interceptor - auto refresh token on 401
api.interceptors.response.use((response) => response, // success - just return response
  async (error) => {
    const originalRequest = error.config

    // if 401 and we haven't already retried
    if(error.response?.status === 401 && !originalRequest._retry) {
      originalRequest._retry = true //mark so we don't retry infinitely

      try{
        // call refresh route - cookie sent automatically
        const res = await axios.post('http://localhost:7551/api/auth/refresh', {}, 
          { withCredentials: true}
        )

        const newToken = res.data.accessToken

        //update token in store
        useAuthStore.getState().setToken(newToken)
        
        //retry the original failed request with new token
        originalRequest.headers.Authorization = `Bearer ${newToken}`
        return api(originalRequest)
      } catch(error) {
        // refresh also failed - logout user
        useAuthStore.getState().logout()
        window.location.href = '/login'
      }
    }
    return Promise.reject(error)
  }
)

export default api