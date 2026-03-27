import { useState } from "react"

export default function BidPayment() {

  const [loading,setLoading] = useState(false)
  const backendBase = (import.meta.env.VITE_BACKEND_URL || "http://localhost:4000").replace(/\/+$/, "")

  const startPayment = async () => {

    setLoading(true)

    const payload = {
      amount:"500",
      firstname:"Farmer",
      email:"farmer@test.com",
      phone:"9999999999",
      return_base_url: window.location.origin,
    }

    const usedBase = backendBase
    const res = await fetch(`${usedBase}/create-payment`,{
      method:"POST",
      headers:{ "Content-Type":"application/json"},
      body:JSON.stringify(payload)
    })

    if (!res.ok) {
      throw new Error(`Payment server error (${res.status}) from ${usedBase}`)
    }

    const data = await res.json()

    const form = document.createElement("form")
    form.method="POST"
    form.action=data.payu_url

    Object.keys(data).forEach(key=>{
      if(key==="payu_url") return

      const input=document.createElement("input")
      input.type="hidden"
      input.name=key
      input.value=data[key]
      form.appendChild(input)
    })

    document.body.appendChild(form)
    form.submit()
  }

  return (

    <div style={{padding:40}}>

      <h2>Escrow Payment</h2>

      <button
        onClick={startPayment}
        disabled={loading}
      >
        {loading ? "Redirecting..." : "Pay via PayU"}
      </button>

    </div>
  )
}
