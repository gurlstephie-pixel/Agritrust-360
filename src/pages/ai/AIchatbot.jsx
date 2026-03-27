import { useState, useRef, useEffect } from "react"
import { agriChat } from "../../lib/geminiService.js"
import { useAuth } from "../../hooks/useAuth.js"

const SUGGESTIONS = {
  farmer: [
    "टमाटर का सही दाम क्या है?",
    "Best time to harvest this season?",
    "How to improve crop grade?"
  ],
  trader: [
    "Which crop has highest demand?",
    "Best bid strategy for tomatoes?",
    "How does escrow work?"
  ],
  logistics: [
    "How is my commission calculated?",
    "Best delivery practices?",
    "How to verify crop quality?"
  ]
}

export default function AIchatbot() {

  const { user } = useAuth()
  const role = user?.role || "farmer"
  const name = user?.name?.split(" ")[0] || "there"

  const WELCOME =
`Hey ${name}! 👋
I'm AgriBot 🌾

Ask me anything about:
• crop prices
• farming tips
• bidding strategies
• AgriTrust360 platform
`

  const [open, setOpen] = useState(false)
  const [msgs, setMsgs] = useState([{ role: "assistant", content: WELCOME }])
  const [input, setInput] = useState("")
  const [loading, setLoading] = useState(false)

  const bottomRef = useRef()

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" })
  }, [msgs])

  const send = async (text) => {

    const message = (text || input).trim()
    if (!message || loading) return

    setInput("")

    const updated = [...msgs, { role: "user", content: message }]
    setMsgs(updated)
    setLoading(true)

    try {

      const uid = user?.supabaseId || user?.id || null
      const reply = await agriChat(updated, role, uid)

      setMsgs(prev => [
        ...prev,
        { role: "assistant", content: reply }
      ])

    } catch (error) {

      console.error(error)

      setMsgs(prev => [
        ...prev,
        {
          role: "assistant",
          content: "⚠️ AI service unavailable. Please try again."
        }
      ])

    } finally {
      setLoading(false)
    }
  }

  const suggestions = SUGGESTIONS[role] || SUGGESTIONS.farmer

  return (
    <>
      {/* Floating Button */}
      <div style={{ position:"fixed", bottom:28, right:28, zIndex:1100 }}>

        {/* AgriBot Label */}
        {!open && (
          <div
            style={{
              position: "absolute",
              bottom: 70,
              right: 0,
              background: "linear-gradient(135deg,#1a4d2e,#2d7a4f)",
              color: "#fff",
              padding: "6px 14px",
              borderRadius: "18px",
              fontSize: 12,
              fontWeight: 700,
              boxShadow: "0 4px 12px rgba(0,0,0,0.2)"
            }}
          >
            AgriBot
          </div>
        )}

        <button
          onClick={()=>setOpen(!open)}
          style={{
            width:60,
            height:60,
            borderRadius:"50%",
            border:"none",
            background:"#1a4d2e",
            color:"#fff",
            fontSize:26,
            cursor:"pointer",
            boxShadow:"0 8px 20px rgba(0,0,0,0.25)"
          }}
        >
          {open ? "✕" : "🤖"}
        </button>

      </div>

      {open && (
        <div
          style={{
            position:"fixed",
            bottom:100,
            right:28,
            width:360,
            height:500,
            background:"#fff",
            borderRadius:20,
            boxShadow:"0 20px 50px rgba(0,0,0,0.2)",
            display:"flex",
            flexDirection:"column",
            overflow:"hidden",
            zIndex:1099
          }}
        >

          {/* Header */}
          <div
            style={{
              background:"#1a4d2e",
              color:"#fff",
              padding:14,
              fontWeight:700,
              fontSize:16
            }}
          >
            AgriBot 🌾
          </div>

          {/* Messages */}
          <div
            style={{
              flex:1,
              overflowY:"auto",
              padding:12,
              display:"flex",
              flexDirection:"column",
              gap:10
            }}
          >

            {msgs.map((m,i)=>(
              <div
                key={i}
                style={{
                  alignSelf:m.role==="user"?"flex-end":"flex-start",
                  background:m.role==="user"?"#1a4d2e":"#f3f4f6",
                  color:m.role==="user"?"#fff":"#000",
                  padding:"8px 12px",
                  borderRadius:12,
                  maxWidth:"80%",
                  fontSize:13
                }}
              >
                {m.content}
              </div>
            ))}

            {loading && (
              <div style={{fontSize:12,color:"#888"}}>
                AgriBot is thinking...
              </div>
            )}

            <div ref={bottomRef}/>
          </div>

          {/* Suggestions */}
          {msgs.length<=2 && (
            <div style={{padding:10,display:"flex",gap:6,flexWrap:"wrap"}}>
              {suggestions.map((s,i)=>(
                <button
                  key={i}
                  onClick={()=>send(s)}
                  style={{
                    padding:"6px 10px",
                    borderRadius:20,
                    border:"1px solid #ddd",
                    fontSize:11,
                    cursor:"pointer",
                    background:"#fafafa"
                  }}
                >
                  {s}
                </button>
              ))}
            </div>
          )}

          {/* Input */}
          <div style={{display:"flex",gap:6,padding:10}}>

            <input
              value={input}
              onChange={e=>setInput(e.target.value)}
              onKeyDown={e=>e.key==="Enter" && send()}
              placeholder="Ask something..."
              style={{
                flex:1,
                padding:8,
                borderRadius:10,
                border:"1px solid #ddd"
              }}
            />

            <button
              onClick={()=>send()}
              style={{
                padding:"8px 12px",
                border:"none",
                background:"#1a4d2e",
                color:"#fff",
                borderRadius:10,
                cursor:"pointer"
              }}
            >
              ➤
            </button>

          </div>

        </div>
      )}
    </>
  )
}
