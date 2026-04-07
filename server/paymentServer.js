import dotenv from "dotenv"
import express from "express"
import crypto from "crypto"
import bodyParser from "body-parser"
import cors from "cors"
import path from "path"
import { fileURLToPath } from "url"

const __filename = fileURLToPath(import.meta.url)
const __dirname = path.dirname(__filename)

// Always load env from server/.env first, regardless of where command is run from
dotenv.config({ path: path.join(__dirname, ".env") })

const app = express()
app.use(cors())
app.use(bodyParser.json())

const PORT = Number(process.env.PORT || 4000)
const PAYMENT_BASE_URL = String(process.env.PAYMENT_BASE_URL || `http://localhost:${PORT}`).trim()

// Remember which SPA base URL initiated a transaction (local dev can vary ports)
const appBaseByTxn = new Map()

// PayU credentials
const MERCHANT_KEY = "xl8B9H"
const MERCHANT_SALT = "lsr2TvchwHxIXcDPgFoK3uJqeJyZPrBm"

// Create payment
app.post("/create-payment", (req, res) => {

  const { amount, firstname, email, phone, return_base_url } = req.body

  const txnid = "txn_" + Date.now()

  const productinfo = "AgriTrust Escrow Payment"

  const requestedBase = String(return_base_url || "").trim()
  const isAllowedReturnBase = /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/i.test(requestedBase)
  const envBase = String(process.env.APP_BASE_URL || "").trim()
  const isAllowedEnvBase = /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/i.test(envBase)
  const appBase = isAllowedEnvBase
    ? envBase
    : (isAllowedReturnBase ? requestedBase : "http://localhost:3000")
  // PayU typically POSTs back to surl/furl. Vite SPA routes don't handle POST well.
  // Route callbacks through this server, then redirect (303) to app GET routes.
  const surl = `${PAYMENT_BASE_URL}/payu/success`
  const furl = `${PAYMENT_BASE_URL}/payu/failure`

  console.log("[PayU] Callback base:", appBase)
  appBaseByTxn.set(txnid, appBase)

  const hashString =
`${MERCHANT_KEY}|${txnid}|${amount}|${productinfo}|${firstname}|${email}|||||||||||${MERCHANT_SALT}`

  const hash = crypto
    .createHash("sha512")
    .update(hashString)
    .digest("hex")

  res.json({
    key: MERCHANT_KEY,
    txnid,
    amount,
    firstname,
    email,
    phone,
    productinfo,
    surl,
    furl,
    hash,
    payu_url: "https://test.payu.in/_payment"
  })
})

app.all("/payu/success", (req, res) => {
  const txnid = req.body?.txnid || req.query?.txnid
  const appBase = String(appBaseByTxn.get(txnid) || process.env.APP_BASE_URL || "http://localhost:3000").trim()
  res.redirect(303, `${appBase}/payment-success`)
})

app.all("/payu/failure", (req, res) => {
  const txnid = req.body?.txnid || req.query?.txnid
  const appBase = String(appBaseByTxn.get(txnid) || process.env.APP_BASE_URL || "http://localhost:3000").trim()

  const payuStatus = req.body?.status || req.query?.status

  let reason = "failed"

  if (!payuStatus) {
    reason = "cancelled"   // user likely cancelled
  } else if (payuStatus === "failure") {
    reason = "failed"
  }

  res.redirect(303, `${appBase}/payment-failure?reason=${encodeURIComponent(reason)}`)
})

app.get("/health", (_req, res) => {
  res.json({ ok: true, service: "payment-server" })
})

app.listen(PORT, () => {
  console.log("Payment server running on port", PORT)
  console.log("[PayU] APP_BASE_URL from env:", process.env.APP_BASE_URL || "(not set)")
})
