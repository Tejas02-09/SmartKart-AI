import { createSlice, createAsyncThunk } from '@reduxjs/toolkit'
import axios from '../../utils/axios'

const tokenKey = 'smartcart_token'

const initialState = {
  user: null,
  token: localStorage.getItem(tokenKey) || null,
  status: 'idle'
}

function authErrorMessage(err) {
  const data = err.response?.data
  if (data?.errors?.length) return data.errors.map((e) => e.msg).join('. ')
  if (data?.message) return data.message
  if (err.code === 'ERR_NETWORK') return 'Cannot reach server — is the backend running on port 5001?'
  return err.message || 'Request failed'
}

export const login = createAsyncThunk('auth/login', async (credentials, { rejectWithValue }) => {
  try {
    const res = await axios.post('/auth/login', credentials)
    return res.data
  } catch (err) {
    return rejectWithValue(authErrorMessage(err))
  }
})

export const register = createAsyncThunk('auth/register', async (data, { rejectWithValue }) => {
  try {
    const res = await axios.post('/users/register', data)
    return res.data
  } catch (err) {
    return rejectWithValue(authErrorMessage(err))
  }
})

const slice = createSlice({
  name: 'auth',
  initialState,
  reducers: {
    logout(state) {
      state.user = null
      state.token = null
      localStorage.removeItem(tokenKey)
    },
    setCredentials(state, action) {
      state.token = action.payload
      localStorage.setItem(tokenKey, action.payload)
    }
  },
  extraReducers(builder) {
    builder
      .addCase(login.fulfilled, (state, action) => {
        state.token = action.payload.token
        state.user = action.payload.user || null
        state.status = 'succeeded'
        localStorage.setItem(tokenKey, action.payload.token)
      })
      .addCase(register.fulfilled, (state, action) => {
        state.status = 'succeeded'
      })
  }
})

export const { logout, setCredentials } = slice.actions
export default slice.reducer
