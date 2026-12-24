import React, { useCallback, useEffect, useState } from 'react'
import {
  ReactFlow,
  Background,
  Controls,
  addEdge,
  useNodesState,
  useEdgesState,
  type Connection,
  type Edge,
  type Node,
} from '@xyflow/react'
import '@xyflow/react/dist/style.css'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Button, Card, Chip } from '@heroui/react'
import {
  ArrowUturnRightIcon,
  ForwardIcon,
  PlusIcon,
  CheckCircleIcon,
} from '@heroicons/react/24/outline'
import { apiClient } from '../../lib/api/client'
import { notify } from '../../lib/notify'
import { Select } from '../ui/Select'

interface WorkflowSummary {
  id: number
  name: string
  trigger_event: string
}

interface InstanceRow {
  id: number
  workflow_id: number
  workflow?: { id: number; name: string }
  subject_type: string
  subject_id: number
  current_node_key?: string
  status: string
  started_at?: string
}

const DEFAULT_NODES: Node[] = [
  { id: 'start_1', position: { x: 250, y: 20 }, data: { label: 'شروع: تکمیل نوبت', nodeType: 'START' } },
  { id: 'cond_1', position: { x: 250, y: 120 }, data: { label: 'شرط: مبلغ بالای ۵۰۰ هزار؟', nodeType: 'CONDITION', condition_expression: 'amount>=500000' } },
  { id: 'task_1', position: { x: 80, y: 240 }, data: { label: 'توقف تا پیگیری منشی VIP', nodeType: 'WAIT_FOR_TASK' } },
  { id: 'end_1', position: { x: 250, y: 360 }, data: { label: 'پایان گردش کار', nodeType: 'END' } },
]

const DEFAULT_EDGES: Edge[] = [
  { id: 'e1', source: 'start_1', target: 'cond_1', label: 'شروع' },
  { id: 'e2', source: 'cond_1', target: 'task_1', label: 'بله' },
  { id: 'e3', source: 'cond_1', target: 'end_1', label: 'خیر' },
  { id: 'e4', source: 'task_1', target: 'end_1', label: 'تکمیل تسک' },
]

export const StatefulWorkflowStudio: React.FC<{ workflows: WorkflowSummary[] }> = ({ workflows }) => {
  const queryClient = useQueryClient()
  const [selectedWorkflowId, setSelectedWorkflowId] = useState<string>(String(workflows[0]?.id || ''))
  const [nodes, setNodes, onNodesChange] = useNodesState<Node>(DEFAULT_NODES)
  const [edges, setEdges, onEdgesChange] = useEdgesState<Edge>(DEFAULT_EDGES)

  const activeWfId = selectedWorkflowId || String(workflows[0]?.id || '')

  const { data: graphData } = useQuery<{
    nodes: Array<{ node_key: string; type: string; label: string; position_x: number; position_y: number; config?: Record<string, any> }>
    edges: Array<{ source_node_key: string; target_node_key: string; label?: string; condition?: string }>
  }>({
    queryKey: ['workflow-graph', activeWfId],
    queryFn: async () => {
      const res = await apiClient.get(`/stateful-workflows/${activeWfId}/graph`)
      return res.data
    },
    enabled: Boolean(activeWfId),
  })

  const { data: instancesData } = useQuery<{ data: InstanceRow[] }>({
    queryKey: ['workflow-instances'],
    queryFn: async () => {
      const res = await apiClient.get('/stateful-workflows/instances')
      return res.data
    },
  })

  useEffect(() => {
    if (graphData?.nodes && graphData.nodes.length > 0) {
      setNodes(
        graphData.nodes.map((n) => ({
          id: n.node_key,
          position: { x: n.position_x || 0, y: n.position_y || 0 },
          data: { label: n.label, nodeType: n.type, ...(n.config || {}) },
        }))
      )
      setEdges(
        (graphData.edges || []).map((e, idx) => ({
          id: `e_${idx}_${e.source_node_key}_${e.target_node_key}`,
          source: e.source_node_key,
          target: e.target_node_key,
          label: e.label || e.condition || '',
        }))
      )
    }
  }, [graphData, setNodes, setEdges])

  const onConnect = useCallback(
    (params: Connection) => setEdges((eds) => addEdge({ ...params, label: 'انتقال' }, eds)),
    [setEdges]
  )

  const addNode = (type: string, label: string) => {
    const key = `${type.toLowerCase()}_${Date.now().toString().slice(-4)}`
    setNodes((prev) => [
      ...prev,
      {
        id: key,
        position: { x: 120 + prev.length * 30, y: 80 + prev.length * 40 },
        data: { label, nodeType: type },
      },
    ])
  }

  const saveGraphMutation = useMutation({
    mutationFn: async () => {
      if (!activeWfId) return
      const res = await apiClient.put(`/stateful-workflows/${activeWfId}/graph`, {
        nodes: nodes.map((n) => ({
          node_key: n.id,
          type: (n.data as any).nodeType || 'ACTION',
          label: String((n.data as any).label || n.id),
          position_x: n.position.x,
          position_y: n.position.y,
          config: n.data,
        })),
        edges: edges.map((e) => ({
          source_node_key: e.source,
          target_node_key: e.target,
          label: typeof e.label === 'string' ? e.label : '',
          condition: typeof e.label === 'string' ? e.label : '',
        })),
      })
      return res.data
    },
    onSuccess: (res) => notify.success(res?.message || 'گراف بصری گردش کار ذخیره شد'),
    onError: () => notify.error('خطا در ذخیره گراف'),
  })

  const advanceMutation = useMutation({
    mutationFn: async (id: number) => apiClient.post(`/stateful-workflows/instances/${id}/advance`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['workflow-instances'] })
      notify.success('پرونده به مرحله بعدی هدایت شد')
    },
  })

  const goBackMutation = useMutation({
    mutationFn: async (id: number) => apiClient.post(`/stateful-workflows/instances/${id}/go-back`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['workflow-instances'] })
      notify.info('پرونده به مرحله قبلی بازگشت داده شد')
    },
  })

  return (
    <div className="space-y-5" dir="rtl">
      {/* Toolbar */}
      <Card className="p-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <Select
            aria-label="انتخاب گردش کار برای طراحی گراف"
            value={activeWfId}
            onChange={(e) => setSelectedWorkflowId(e.target.value)}
            className="h-9 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 text-xs font-bold"
          >
            {workflows.map((w) => (
              <option key={w.id} value={w.id}>
                {w.name}
              </option>
            ))}
          </Select>

          <Button size="sm" variant="secondary" onPress={() => addNode('CONDITION', 'شرط دوراهی (بله/خیر)')}>
            <PlusIcon className="h-3.5 w-3.5" />
            گره شرط
          </Button>
          <Button size="sm" variant="secondary" onPress={() => addNode('WAIT_FOR_TASK', 'توقف تا تکمیل تسک')}>
            <PlusIcon className="h-3.5 w-3.5" />
            تسک انسانی
          </Button>
          <Button size="sm" variant="secondary" onPress={() => addNode('ACTION', 'عملیات خودکار (پیامک/اعلان)')}>
            <PlusIcon className="h-3.5 w-3.5" />
            گره اکشن
          </Button>
        </div>

        <Button
          size="sm"
          variant="primary"
          isDisabled={!activeWfId || saveGraphMutation.isPending}
          onPress={() => saveGraphMutation.mutate()}
        >
          <CheckCircleIcon className="h-4 w-4" />
          ذخیره گراف بصری
        </Button>
      </Card>

      {/* React Flow Visual Canvas */}
      <Card className="h-[380px] overflow-hidden border border-slate-200 dark:border-slate-800" dir="ltr">
        <ReactFlow
          nodes={nodes}
          edges={edges}
          onNodesChange={onNodesChange}
          onEdgesChange={onEdgesChange}
          onConnect={onConnect}
          fitView
        >
          <Background />
          <Controls />
        </ReactFlow>
      </Card>

      {/* Active Stateful Instances Table */}
      <Card className="p-5 space-y-3">
        <h3 className="text-sm font-black text-slate-900 dark:text-white">
          پرونده‌های زنده در جریان (Active Workflow Instances)
        </h3>
        <div className="space-y-2">
          {(instancesData?.data ?? []).map((inst) => (
            <div
              key={inst.id}
              className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200/80 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/40 p-3"
            >
              <div className="space-y-0.5">
                <div className="text-xs font-black text-slate-900 dark:text-white">
                  {inst.workflow?.name || `گردش کار #${inst.workflow_id}`} — {inst.subject_type} #{inst.subject_id}
                </div>
                <div className="flex items-center gap-2 text-[11px] text-slate-500">
                  <span>گره فعلی: <strong className="font-mono">{inst.current_node_key || '—'}</strong></span>
                  <Chip
                    size="sm"
                    variant="soft"
                    color={inst.status === 'completed' ? 'success' : inst.status === 'waiting_task' ? 'warning' : 'accent'}
                  >
                    {inst.status}
                  </Chip>
                </div>
              </div>

              {inst.status !== 'completed' && (
                <div className="flex items-center gap-2">
                  <Button size="sm" variant="secondary" onPress={() => goBackMutation.mutate(inst.id)}>
                    <ArrowUturnRightIcon className="h-3.5 w-3.5" />
                    بازگشت (GoBack)
                  </Button>
                  <Button size="sm" variant="primary" onPress={() => advanceMutation.mutate(inst.id)}>
                    <ForwardIcon className="h-3.5 w-3.5" />
                    پیش‌برد مرحله
                  </Button>
                </div>
              )}
            </div>
          ))}
          {(instancesData?.data ?? []).length === 0 && (
            <div className="py-6 text-center text-xs text-slate-400">
              هنوز پرونده زنده‌ای در گراف گردش کار آغاز نشده است.
            </div>
          )}
        </div>
      </Card>
    </div>
  )
}
