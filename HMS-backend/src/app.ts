import 'dotenv/config'
import express from 'express'
import cors from 'cors'
import helmet from 'helmet'
import { authenticate } from './middleware/authMiddleware'
import { errorMiddleware } from './middleware/errorMiddleware'
import { pool } from './config/database'
import authRoutes from './routes/authRoutes'
import patientRoutes from './routes/patientRoutes'
import doctorRoutes from './routes/doctorRoutes'
import nurseRoutes from './routes/nurseRoutes'
import appointmentRoutes from './routes/appointmentRoutes'
import medicalRecordRoutes from './routes/medicalRecordRoutes'
import prescriptionRoutes from './routes/prescriptionRoutes'
import paymentRoutes from './routes/paymentRoutes'
import workspaceRoutes from './routes/workspaceRoutes'

const app = express()
const allowedOrigins = (process.env.FRONTEND_ORIGIN || 'http://localhost:5173')
  .split(',')
  .map((origin) => origin.trim())

app.disable('x-powered-by')
app.use(helmet())
app.use(cors({ origin: allowedOrigins, credentials: true }))
app.use(express.json({ limit: '1mb' }))

app.get('/api/health', async (_request, response) => {
  try {
    await pool.query('SELECT 1')
    response.json({ status: 'ok', service: 'hms-backend', database: 'connected' })
  } catch (error) {
    console.error('Database health check failed:', error)
    response.status(503).json({ status: 'error', service: 'hms-backend', database: 'unavailable' })
  }
})

const api = express.Router()
api.use('/auth', authRoutes)
api.use(authenticate)
api.use('/patients', patientRoutes)
api.use('/doctors', doctorRoutes)
api.use('/nurses', nurseRoutes)
api.use('/appointments', appointmentRoutes)
api.use('/medical-records', medicalRecordRoutes)
api.use('/prescriptions', prescriptionRoutes)
api.use('/payments', paymentRoutes)
api.use('/', workspaceRoutes)

app.use('/api/v1', api)
app.use((_request, response) => {
  response.status(404).json({ error: 'Route not found.' })
})
app.use(errorMiddleware)

export default app