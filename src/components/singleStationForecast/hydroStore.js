import {
  HYDRO_MODELS,
  cloneBasins,
  createSchemesStore,
  extractParamsMap
} from '@/mock/data/hydroTwin'
import { cloneEvents, cloneSampleSets } from '@/mock/data/hydroEvents'

export function createHydroState() {
  const basins = cloneBasins()
  const schemes = createSchemesStore()
  const events = cloneEvents()
  const sampleSets = cloneSampleSets()
  const modelKey = 'xaj'
  const activeSchemeIds = {}
  Object.keys(HYDRO_MODELS).forEach((k) => {
    activeSchemeIds[k] = schemes[k][0].id
  })
  const compareEvent = events.find((e) => e.enabled && (e.tags || []).includes('compare')) || events[0]
  const calibSet = sampleSets.find((s) => s.purpose === 'calib') || sampleSets[0]
  const validSet = sampleSets.find((s) => s.purpose === 'valid') || sampleSets[0]
  return {
    basins,
    basinId: basins[0].id,
    modelKey,
    schemes,
    activeSchemeIds,
    paramsMap: { ...schemes[modelKey][0].params },
    schemeDirty: false,
    forecastPayload: null,
    scenarios: [],
    scenarioId: null,
    calibrationId: null,
    upstreamStcd: '',
    area: 1000,
    events,
    sampleSets,
    compareEventId: compareEvent ? compareEvent.id : '',
    calibSetId: calibSet ? calibSet.id : '',
    validSetId: validSet ? validSet.id : ''
  }
}

export function getBasin(state) {
  return state.basins.find((b) => b.id === state.basinId) || state.basins[0]
}

export function getModel(state) {
  return HYDRO_MODELS[state.modelKey] || HYDRO_MODELS.xaj
}

export function getSchemeList(state) {
  return state.schemes[state.modelKey] || []
}

export function getActiveScheme(state) {
  const list = getSchemeList(state)
  const id = state.activeSchemeIds[state.modelKey]
  return list.find((s) => s.id === id) || list[0]
}

export function applySchemeParams(state, schemeId) {
  const list = getSchemeList(state)
  const sch = list.find((s) => s.id === schemeId) || list[0]
  if (!sch) return
  state.activeSchemeIds[state.modelKey] = sch.id
  state.paramsMap = { ...sch.params }
  state.schemeDirty = false
}

export function resetDefaultParams(state) {
  state.paramsMap = extractParamsMap(state.modelKey)
  state.schemeDirty = true
}

export function saveCurrentScheme(state) {
  const sch = getActiveScheme(state)
  if (!sch) return
  sch.params = { ...state.paramsMap }
  const d = new Date()
  sch.updatedAt = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
  state.schemeDirty = false
}

export function createScheme(state, payload = {}) {
  const name = typeof payload === 'string' ? payload : payload.name
  const desc = typeof payload === 'string' ? '用户新建方案' : (payload.desc || '')
  const copyFromId = typeof payload === 'string' ? '' : payload.copyFromId
  const list = getSchemeList(state)
  const source = list.find((s) => s.id === copyFromId) || getActiveScheme(state)
  const id = `${state.modelKey}_sch_${Date.now()}`
  const sch = {
    id,
    name: name || `新方案_${list.length + 1}`,
    desc: desc || '用户新建方案',
    updatedAt: new Date().toISOString().slice(0, 10),
    params: { ...(source ? source.params : state.paramsMap) }
  }
  state.schemes[state.modelKey].push(sch)
  state.activeSchemeIds[state.modelKey] = id
  state.paramsMap = { ...sch.params }
  state.schemeDirty = false
  return sch
}

export function renameScheme(state, { name, desc } = {}) {
  const sch = getActiveScheme(state)
  if (!sch || !name) return null
  sch.name = name
  if (desc !== undefined) sch.desc = desc
  const d = new Date()
  sch.updatedAt = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
  return sch
}

export function switchModel(state, modelKey) {
  if (!HYDRO_MODELS[modelKey]) return
  state.modelKey = modelKey
  applySchemeParams(state, state.activeSchemeIds[modelKey])
}

export function getCompareEvents(state) {
  return (state.events || []).filter((e) => e.enabled && (e.tags || []).includes('compare'))
}

export function getSampleSetsByPurpose(state, purpose) {
  return (state.sampleSets || []).filter((s) => s.purpose === purpose)
}

export function upsertEvent(state, form) {
  const payload = {
    id: form.id || `ev_${Date.now()}`,
    name: form.name,
    basinId: form.basinId,
    startAt: form.startAt,
    endAt: form.endAt,
    peakQ: Number(form.peakQ) || 0,
    peakTime: form.peakTime || '',
    tags: Array.isArray(form.tags) ? [...form.tags] : [],
    grade: form.grade || '乙级',
    nse: form.nse != null ? Number(form.nse) : 0.85,
    peakErr: form.peakErr != null ? Number(form.peakErr) : 5,
    timeErr: form.timeErr != null ? Number(form.timeErr) : 1,
    remark: form.remark || '',
    enabled: form.enabled !== false
  }
  const idx = state.events.findIndex((e) => e.id === payload.id)
  if (idx >= 0) state.events.splice(idx, 1, payload)
  else state.events.push(payload)
  return payload
}

export function removeEvent(state, eventId) {
  if (state.events.length <= 1) return false
  state.events = state.events.filter((e) => e.id !== eventId)
  state.sampleSets.forEach((s) => {
    s.eventIds = (s.eventIds || []).filter((id) => id !== eventId)
  })
  if (state.compareEventId === eventId) {
    const next = getCompareEvents(state)[0]
    state.compareEventId = next ? next.id : ''
  }
  return true
}

export function upsertSampleSet(state, form) {
  const payload = {
    id: form.id || `set_${Date.now()}`,
    name: form.name,
    purpose: form.purpose || 'calib',
    eventIds: Array.isArray(form.eventIds) ? [...form.eventIds] : [],
    remark: form.remark || ''
  }
  const idx = state.sampleSets.findIndex((s) => s.id === payload.id)
  if (idx >= 0) state.sampleSets.splice(idx, 1, payload)
  else state.sampleSets.push(payload)
  return payload
}

export function removeSampleSet(state, setId) {
  if (state.sampleSets.length <= 1) return false
  state.sampleSets = state.sampleSets.filter((s) => s.id !== setId)
  if (state.calibSetId === setId) {
    const next = getSampleSetsByPurpose(state, 'calib')[0]
    state.calibSetId = next ? next.id : ''
  }
  if (state.validSetId === setId) {
    const next = getSampleSetsByPurpose(state, 'valid')[0]
    state.validSetId = next ? next.id : ''
  }
  return true
}
