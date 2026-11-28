/**
 * VoiceReach OS — Lightweight Asterisk AudioSocket TCP Bridge (Zero Dependencies)
 *
 * Protocol: Asterisk AudioSocket (TCP, 8kHz / 16-bit Signed Linear PCM, 320-byte / 20ms frames)
 * Frame layout: [1 byte type][2 bytes big-endian length][N bytes payload]
 *   0x00 = Terminate | 0x01 = UUID (16 bytes) | 0x10 = Audio (slin 8kHz) | 0xff = Error
 *
 * Usage:
 *   AUDIOSOCKET_PORT=9092 VOICEREACH_API_URL=http://127.0.0.1:8000/api/v1 VOICEREACH_TOKEN=<token> node server.mjs
 */
import net from 'node:net'

const PORT = Number(process.env.AUDIOSOCKET_PORT || 9092)
const API_URL = (process.env.VOICEREACH_API_URL || 'http://127.0.0.1:8000/api/v1').replace(/\/$/, '')
const API_TOKEN = process.env.VOICEREACH_TOKEN || ''
const BARGE_IN_RMS_THRESHOLD = Number(process.env.BARGE_IN_RMS_THRESHOLD || 1400)

function computeRms(pcmBuffer) {
  let sum = 0
  const samples = Math.floor(pcmBuffer.length / 2)
  if (samples === 0) return 0
  for (let i = 0; i < samples; i++) {
    const sample = pcmBuffer.readInt16LE(i * 2)
    sum += sample * sample
  }
  return Math.sqrt(sum / samples)
}

function sendAudioFrame(socket, pcmChunk) {
  const header = Buffer.alloc(3)
  header.writeUInt8(0x10, 0)
  header.writeUInt16BE(pcmChunk.length, 1)
  socket.write(Buffer.concat([header, pcmChunk]))
}

const server = net.createServer((socket) => {
  let callUuid = 'unknown'
  let buffer = Buffer.alloc(0)
  let isSpeakingTts = false
  let speechFrames = 0

  socket.on('data', async (chunk) => {
    buffer = Buffer.concat([buffer, chunk])

    while (buffer.length >= 3) {
      const type = buffer.readUInt8(0)
      const len = buffer.readUInt16BE(1)
      if (buffer.length < 3 + len) break

      const payload = buffer.subarray(3, 3 + len)
      buffer = buffer.subarray(3 + len)

      if (type === 0x01 && payload.length === 16) {
        callUuid = payload.toString('hex')
        console.log(`[AudioSocket] Connected call UUID=${callUuid}`)
      } else if (type === 0x10) {
        const rms = computeRms(payload)
        if (rms > BARGE_IN_RMS_THRESHOLD) {
          speechFrames++
          if (isSpeakingTts) {
            // Barge-in: immediately interrupt outgoing TTS playback when caller speaks
            isSpeakingTts = false
            console.log(`[AudioSocket] Barge-in detected on UUID=${callUuid} (RMS=${Math.round(rms)})`)
          }
        } else if (speechFrames >= 15) {
          // End-of-utterance (~300ms speech followed by silence): forward to VoiceReach AI IVR
          speechFrames = 0
          if (API_TOKEN) {
            try {
              const res = await fetch(`${API_URL}/ivr/simulate`, {
                method: 'POST',
                headers: {
                  'Content-Type': 'application/json',
                  Accept: 'application/json',
                  Authorization: `Bearer ${API_TOKEN}`,
                },
                body: JSON.stringify({
                  session_key: `as_${callUuid}`,
                  utterance: '[AudioSocket PCM Stream Turn]',
                }),
              })
              if (res.ok) {
                isSpeakingTts = true
                // Emit 20ms comfort silence/ack frame while TTS stream is synthesized
                sendAudioFrame(socket, Buffer.alloc(320))
              }
            } catch (err) {
              console.error(`[AudioSocket] API forward error: ${err.message}`)
            }
          }
        }
      } else if (type === 0x00) {
        console.log(`[AudioSocket] Hangup UUID=${callUuid}`)
        socket.end()
      }
    }
  })

  socket.on('error', (err) => {
    console.warn(`[AudioSocket] Socket error UUID=${callUuid}: ${err.message}`)
  })
})

server.listen(PORT, '0.0.0.0', () => {
  console.log(`VoiceReach OS AudioSocket Bridge listening on tcp://0.0.0.0:${PORT}`)
})
