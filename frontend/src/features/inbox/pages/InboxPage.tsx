import React, { useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Inbox, Send, Plus, CheckCircle2 } from 'lucide-react'
import { apiClient } from '../../../lib/api/client'
import { Card } from '../../../components/ui/Card'
import { Button } from '../../../components/ui/Button'
import { Badge } from '../../../components/ui/Badge'
import { formatJalali } from '../../../lib/jalali'
import { Select } from '../../../components/ui/Select'

type Channel = 'sms' | 'bale' | 'eitaa' | 'web_chat'

interface InboxContact {
  id: number
  first_name: string
  last_name?: string | null
  phone_primary?: string | null
}

interface InboxMessage {
  id: number
  sender_type: string
  body: string
  status: string
  created_at: string
  user?: { id: number; name: string } | null
  contact?: InboxContact | null
}

interface Conversation {
  id: number
  channel: Channel
  subject?: string | null
  external_id?: string | null
  status: string
  unread_count: number
  last_message_at?: string | null
  contact?: InboxContact | null
  messages_count?: number
  messages?: InboxMessage[]
}

const channelLabels: Record<Channel, string> = {
  sms: 'پیامک',
  bale: 'بله',
  eitaa: 'ایتا',
  web_chat: 'چت وب',
}

const channelTone: Record<Channel, 'primary' | 'success' | 'warning' | 'neutral'> = {
  sms: 'primary',
  bale: 'success',
  eitaa: 'warning',
  web_chat: 'neutral',
}

export const InboxPage: React.FC = () => {
  const queryClient = useQueryClient()
  const [selectedId, setSelectedId] = useState<number | null>(null)
  const [channelFilter, setChannelFilter] = useState<string>('')
  const [showNew, setShowNew] = useState(false)
  const [newChannel, setNewChannel] = useState<Channel>('sms')
  const [newExternalId, setNewExternalId] = useState('')
  const [newSubject, setNewSubject] = useState('')
  const [newContactId, setNewContactId] = useState('')
  const [replyBody, setReplyBody] = useState('')
  const [error, setError] = useState('')

  const { data: listData, isLoading } = useQuery<{ data: Conversation[] }>({
    queryKey: ['inbox-conversations', channelFilter],
    queryFn: async () => {
      const params = new URLSearchParams()
      if (channelFilter) params.append('channel', channelFilter)
      const res = await apiClient.get(`/inbox/conversations?${params.toString()}`)
      return res.data
    },
  })

  const { data: contactsData } = useQuery<{ data: InboxContact[] }>({
    queryKey: ['inbox-contacts'],
    queryFn: async () => {
      const res = await apiClient.get('/contacts?per_page=100')
      return res.data
    },
  })

  const conversations = listData?.data || []
  const activeId = selectedId ?? conversations[0]?.id ?? null

  const { data: detailData } = useQuery<{ conversation: Conversation }>({
    queryKey: ['inbox-conversation', activeId],
    queryFn: async () => {
      const res = await apiClient.get(`/inbox/conversations/${activeId}`)
      return res.data
    },
    enabled: !!activeId,
  })

  const createMutation = useMutation({
    mutationFn: async () => {
      const res = await apiClient.post('/inbox/conversations', {
        channel: newChannel,
        external_id: newExternalId.trim() || undefined,
        subject: newSubject.trim() || undefined,
        contact_id: newContactId ? Number(newContactId) : undefined,
      })
      return res.data.conversation as Conversation
    },
    onSuccess: (conversation) => {
      queryClient.invalidateQueries({ queryKey: ['inbox-conversations'] })
      setSelectedId(conversation.id)
      setShowNew(false)
      setNewExternalId('')
      setNewSubject('')
      setNewContactId('')
      setError('')
    },
    onError: (err: any) => setError(err?.response?.data?.message || 'ایجاد گفت‌وگو ناموفق بود.'),
  })

  const replyMutation = useMutation({
    mutationFn: async (body: string) => {
      await apiClient.post(`/inbox/conversations/${activeId}/messages`, { body })
    },
    onSuccess: () => {
      setReplyBody('')
      setError('')
      queryClient.invalidateQueries({ queryKey: ['inbox-conversation', activeId] })
      queryClient.invalidateQueries({ queryKey: ['inbox-conversations'] })
    },
    onError: (err: any) => setError(err?.response?.data?.message || 'ارسال پیام ناموفق بود.'),
  })

  const closeMutation = useMutation({
    mutationFn: async () => {
      await apiClient.post(`/inbox/conversations/${activeId}/close`)
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['inbox-conversation', activeId] })
      queryClient.invalidateQueries({ queryKey: ['inbox-conversations'] })
    },
  })

  const contacts = contactsData?.data || []
  const active = detailData?.conversation

  const handleReply = (e: React.FormEvent) => {
    e.preventDefault()
    if (!replyBody.trim() || !activeId) return
    replyMutation.mutate(replyBody.trim())
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-black text-slate-900 dark:text-slate-100 flex items-center gap-2">
            <Inbox className="h-5 w-5 text-blue-600" />
            صندوق پیام چندکاناله
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            گفت‌وگوهای پیامک، بله، ایتا و چت وب را در یک جا مدیریت کنید.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Select
            value={channelFilter}
            onChange={(e) => setChannelFilter(e.target.value)}
            className="rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-xs"
          >
            <option value="">همه کانال‌ها</option>
            <option value="sms">پیامک</option>
            <option value="bale">بله</option>
            <option value="eitaa">ایتا</option>
            <option value="web_chat">چت وب</option>
          </Select>
          <Button size="sm" icon={<Plus className="h-4 w-4" />} onClick={() => setShowNew((v) => !v)}>
            گفت‌وگوی جدید
          </Button>
        </div>
      </div>

      {showNew && (
        <Card className="p-4">
          <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
            <Select
              value={newChannel}
              onChange={(e) => setNewChannel(e.target.value as Channel)}
              className="rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-xs"
            >
              <option value="sms">پیامک</option>
              <option value="bale">بله</option>
              <option value="eitaa">ایتا</option>
              <option value="web_chat">چت وب</option>
            </Select>
            <input
              value={newExternalId}
              onChange={(e) => setNewExternalId(e.target.value)}
              placeholder="شماره موبایل / شناسه چت"
              className="rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-xs"
            />
            <Select
              value={newContactId}
              onChange={(e) => setNewContactId(e.target.value)}
              className="rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-xs"
            >
              <option value="">مخاطب (اختیاری)</option>
              {contacts.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.first_name} {c.last_name || ''} - {c.phone_primary}
                </option>
              ))}
            </Select>
            <input
              value={newSubject}
              onChange={(e) => setNewSubject(e.target.value)}
              placeholder="موضوع (اختیاری)"
              className="rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-xs"
            />
          </div>
          <div className="mt-3 flex justify-end">
            <Button size="sm" isLoading={createMutation.isPending} onClick={() => createMutation.mutate()}>
              ایجاد گفت‌وگو
            </Button>
          </div>
        </Card>
      )}

      {error && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs text-rose-700 dark:border-rose-900 dark:bg-rose-950/30 dark:text-rose-300">
          {error}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <Card className="p-0 overflow-hidden lg:col-span-1">
          <div className="max-h-[65vh] overflow-y-auto divide-y divide-slate-100 dark:divide-slate-800">
            {isLoading ? (
              <div className="p-8 text-center text-xs text-slate-400">در حال بارگذاری...</div>
            ) : conversations.length === 0 ? (
              <div className="p-8 text-center text-xs text-slate-400">گفت‌وگویی وجود ندارد.</div>
            ) : (
              conversations.map((conv) => (
                <button
                  key={conv.id}
                  type="button"
                  onClick={() => setSelectedId(conv.id)}
                  className={`w-full text-right p-3.5 transition-colors cursor-pointer ${
                    activeId === conv.id
                      ? 'bg-blue-50 dark:bg-blue-950/30'
                      : 'hover:bg-slate-50 dark:hover:bg-slate-800/50'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-bold text-slate-800 dark:text-slate-100 truncate">
                      {conv.contact
                        ? `${conv.contact.first_name} ${conv.contact.last_name || ''}`
                        : conv.subject || conv.external_id || `گفت‌وگو #${conv.id}`}
                    </span>
                    <span className="flex items-center gap-1">
                      {conv.unread_count > 0 && (
                        <span className="rounded-full bg-rose-500 px-1.5 py-0.5 text-[10px] text-white">
                          {conv.unread_count}
                        </span>
                      )}
                      <Badge variant={channelTone[conv.channel]} size="sm">
                        {channelLabels[conv.channel]}
                      </Badge>
                    </span>
                  </div>
                  <div className="mt-1 flex items-center justify-between text-[11px] text-slate-400">
                    <span dir="ltr">{conv.external_id || conv.contact?.phone_primary || '-'}</span>
                    <span>{conv.last_message_at ? formatJalali(conv.last_message_at, true) : ''}</span>
                  </div>
                </button>
              ))
            )}
          </div>
        </Card>

        <Card className="p-0 overflow-hidden lg:col-span-2 flex flex-col">
          {!active ? (
            <div className="p-12 text-center text-xs text-slate-400">یک گفت‌وگو را انتخاب کنید.</div>
          ) : (
            <>
              <div className="p-4 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between gap-2">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-bold text-slate-900 dark:text-slate-100">
                      {active.contact
                        ? `${active.contact.first_name} ${active.contact.last_name || ''}`
                        : active.subject || `گفت‌وگو #${active.id}`}
                    </span>
                    <Badge variant={channelTone[active.channel]} size="sm">
                      {channelLabels[active.channel]}
                    </Badge>
                    <Badge variant={active.status === 'open' ? 'success' : 'neutral'} size="sm">
                      {active.status === 'open' ? 'باز' : 'بسته'}
                    </Badge>
                  </div>
                  <div className="text-[11px] text-slate-400 mt-1" dir="ltr">
                    {active.external_id || active.contact?.phone_primary || active.subject || '-'}
                  </div>
                </div>
                {active.status === 'open' && (
                  <Button
                    size="sm"
                    variant="outline"
                    icon={<CheckCircle2 className="h-3.5 w-3.5" />}
                    isLoading={closeMutation.isPending}
                    onClick={() => closeMutation.mutate()}
                  >
                    بستن
                  </Button>
                )}
              </div>

              <div className="flex-1 max-h-[48vh] overflow-y-auto p-4 space-y-3 bg-slate-50/40 dark:bg-slate-900/20">
                {(active.messages || []).length === 0 ? (
                  <div className="text-center text-xs text-slate-400 py-8">هنوز پیامی رد و بدل نشده است.</div>
                ) : (
                  (active.messages || []).map((msg) => (
                    <div
                      key={msg.id}
                      className={`max-w-[80%] rounded-xl p-3 text-xs leading-relaxed ${
                        msg.sender_type === 'contact'
                          ? 'bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700'
                          : 'ml-auto bg-blue-600 text-white'
                      }`}
                    >
                      <div className="text-[10px] opacity-70 mb-1">
                        {msg.sender_type === 'contact'
                          ? active.contact
                            ? `${active.contact.first_name} ${active.contact.last_name || ''}`
                            : 'مخاطب'
                          : msg.user?.name || 'کارشناس'}{' '}
                        · {formatJalali(msg.created_at, true)}
                      </div>
                      <div className="whitespace-pre-wrap">{msg.body}</div>
                      {msg.sender_type !== 'contact' && msg.status === 'failed' && (
                        <div className="text-[10px] mt-1 text-rose-200">ارسال ناموفق</div>
                      )}
                    </div>
                  ))
                )}
              </div>

              <form onSubmit={handleReply} className="p-3 border-t border-slate-100 dark:border-slate-800 flex items-end gap-2">
                <textarea
                  rows={2}
                  value={replyBody}
                  onChange={(e) => setReplyBody(e.target.value)}
                  placeholder="پاسخ خود را بنویسید..."
                  className="flex-1 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 p-2.5 text-xs"
                />
                <Button type="submit" size="sm" isLoading={replyMutation.isPending} icon={<Send className="h-3.5 w-3.5" />}>
                  ارسال
                </Button>
              </form>
            </>
          )}
        </Card>
      </div>
    </div>
  )
}
