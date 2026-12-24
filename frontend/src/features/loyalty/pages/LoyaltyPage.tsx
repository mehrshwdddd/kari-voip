import React, { useEffect, useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { Award } from 'lucide-react'
import { apiClient } from '../../../lib/api/client'
import { Card } from '../../../components/ui/Card'
import { ContactLoyaltyPanel } from '../../../components/crm/ContactLoyaltyPanel'
import { Select } from '../../../components/ui/Select'

interface ContactOption {
  id: number
  first_name: string
  last_name?: string | null
  phone_primary: string
  loyalty_points?: number
}

export const LoyaltyPage: React.FC = () => {
  const [contactId, setContactId] = useState('')

  const { data } = useQuery<{ data: ContactOption[] }>({
    queryKey: ['loyalty-contacts'],
    queryFn: async () => (await apiClient.get('/contacts?per_page=100')).data,
  })

  const contacts = data?.data ?? []

  useEffect(() => {
    if (!contactId && contacts.length > 0) {
      setContactId(String(contacts[0].id))
    }
  }, [contactId, contacts])

  return (
    <div className="space-y-6" dir="rtl">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-black text-slate-900 dark:text-slate-100">باشگاه مشتریان و امتیازها</h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            مشاهده موجودی امتیاز، ثبت امتیاز دستی و استفاده از امتیاز مشتریان
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Award className="h-5 w-5 text-amber-500" />
          <div className="w-64">
            <Select
              aria-label="انتخاب مشتری"
              value={contactId}
              onChange={(e) => setContactId(e.target.value)}
              className="w-full min-h-[42px] rounded-2xl border border-slate-300 bg-white px-3 text-xs dark:border-white/[0.1] dark:bg-[#141517] dark:text-slate-100"
            >
              <option value="">انتخاب مشتری...</option>
              {contacts.map((contact) => (
                <option key={contact.id} value={contact.id}>
                  {contact.first_name} {contact.last_name || ''} — {contact.phone_primary}
                </option>
              ))}
            </Select>
          </div>
        </div>
      </div>

      {contactId ? (
        <ContactLoyaltyPanel contactId={Number(contactId)} />
      ) : (
        <Card className="p-8 text-center text-xs text-slate-400">
          برای مشاهده امتیازها ابتدا یک مشتری انتخاب کنید.
        </Card>
      )}
    </div>
  )
}
