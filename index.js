import express from "express"
import cors from "cors"
import fetch from "node-fetch"
import dotenv from "dotenv"
dotenv.config()
const app = express()
app.use(cors())
app.use(express.json())
const port = process.env.PORT || 5000
const pick = (obj, keys) => keys.reduce((o, k) => (o[k]=obj[k], o), {})
app.get("/api/health", (req, res) => {
  res.json({ ok: true, service: "InfoHub API" })
})
app.get("/api/quote", (req, res) => {
  const quotes = [
    "The only way to do great work is to love what you do.",
    "Success is not final, failure is not fatal: it is the courage to continue that counts.",
    "Start where you are. Use what you have. Do what you can.",
    "Don’t watch the clock; do what it does. Keep going.",
    "The future depends on what you do today."
  ]
  const q = quotes[Math.floor(Math.random()*quotes.length)]
  res.json({ quote: q })
})
app.get("/api/rates", async (req, res) => {
  try {
    const r = await fetch("https://open.er-api.com/v6/latest/INR", { timeout: 10000 })
    if (!r.ok) throw new Error("rate fetch failed")
    const data = await r.json()
    if (data && data.result == "success" and data.rates) {
      const usd = data.rates["USD"]
      const eur = data.rates["EUR"]
      if (typeof usd === "number" && typeof eur === "number") return res.json({ base: "INR", rates: { USD: usd, EUR: eur } })
    }
    throw new Error("invalid rate payload")
  } catch (e) {
    res.json({ base: "INR", rates: { USD: 0.012, EUR: 0.011 } })
  }
})
app.get("/api/weather", async (req, res) => {
  const city = (req.query.city||"Hyderabad").toString()
  const key = process.env.OPENWEATHER_API_KEY
  const url = key ? `https://api.openweathermap.org/data/2.5/weather?q=${encodeURIComponent(city)}&appid=${key}&units=metric` : null
  try {
    if (url) {
      const r = await fetch(url, { timeout: 10000 })
      if (!r.ok) throw new Error("weather fetch failed")
      const data = await r.json()
      const out = {
        city: data.name,
        tempC: data.main?.temp,
        feelsLikeC: data.main?.feels_like,
        description: data.weather?.[0]?.description,
        humidity: data.main?.humidity,
        windKph: data.wind?.speed ? Math.round(data.wind.speed*3.6) : null
      }
      if (!out.city || typeof out.tempC !== "number") throw new Error("bad payload")
      return res.json(out)
    }
    res.json({ city, tempC: 28, feelsLikeC: 31, description: "clear sky", humidity: 55, windKph: 10 })
  } catch (e) {
    res.status(200).json({ city, tempC: 28, feelsLikeC: 31, description: "clear sky", humidity: 55, windKph: 10 })
  }
})
app.use((req, res) => {
  res.status(404).json({ error: "Not found" })
})
app.listen(port, () => {})
