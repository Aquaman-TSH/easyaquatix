// Pure, UI-independent logic for the Aquarium Tools page.
// These are general hobby reference guides, not species-specific prescriptions.

export const LITERS_PER_US_GALLON = 3.78541
export const LITERS_PER_IMPERIAL_GALLON = 4.54609

const normalizeUnit = (unit) => String(unit || '').toLowerCase().trim()

const finiteNumber = (value, label) => {
  const n = Number(value)
  if (!Number.isFinite(n)) throw new Error(`${label} must be a number`)
  return n
}

const positiveNumber = (value, label) => {
  const n = finiteNumber(value, label)
  if (n <= 0) throw new Error(`${label} must be greater than zero`)
  return n
}

export function round(value, decimals = 1) {
  const factor = 10 ** decimals
  return Math.round((value + Number.EPSILON) * factor) / factor
}

export function toGallons(value, unit = 'gallons') {
  const n = finiteNumber(value, 'Volume')
  if (n < 0) throw new Error('Volume cannot be negative')

  switch (normalizeUnit(unit)) {
    case 'liters':
    case 'liter':
    case 'l':
      return n / LITERS_PER_US_GALLON
    case 'imperial':
    case 'imperial gallons':
    case 'imp':
      return (n * LITERS_PER_IMPERIAL_GALLON) / LITERS_PER_US_GALLON
    case 'gallons':
    case 'gallon':
    case 'gal':
    case 'us':
    default:
      return n
  }
}

export function toLiters(value, unit = 'gallons') {
  return toGallons(value, unit) * LITERS_PER_US_GALLON
}

export function calculateWaterChange(volume, changePercent) {
  const vol = positiveNumber(volume, 'Tank volume')
  const pct = positiveNumber(changePercent, 'Change percentage')
  if (pct > 100) throw new Error('Change percentage cannot exceed 100')
  return round(vol * (pct / 100), 2)
}

export function calculateMedicationDose(volume, unit, dosagePerGallon) {
  const gallons = toGallons(positiveNumber(volume, 'Tank volume'), unit)
  const dosage = positiveNumber(dosagePerGallon, 'Dosage per gallon')
  return round(gallons * dosage, 2)
}

export function calculateTankVolume({
  length,
  width,
  height,
  dimensionUnit = 'inches',
  displacementPercent = 10,
}) {
  const l = positiveNumber(length, 'Length')
  const w = positiveNumber(width, 'Width')
  const h = positiveNumber(height, 'Height')
  const displacement = finiteNumber(displacementPercent, 'Displacement')
  if (displacement < 0 || displacement > 50) {
    throw new Error('Displacement must be between 0% and 50%')
  }

  const unit = normalizeUnit(dimensionUnit)
  let grossLiters

  if (unit === 'inches' || unit === 'inch' || unit === 'in') {
    grossLiters = l * w * h * 0.016387064
  } else if (unit === 'cm' || unit === 'centimeters' || unit === 'centimetres') {
    grossLiters = (l * w * h) / 1000
  } else {
    throw new Error('Dimension unit must be inches or cm')
  }

  const waterFactor = 1 - displacement / 100

  return {
    grossLiters: round(grossLiters, 1),
    grossGallons: round(grossLiters / LITERS_PER_US_GALLON, 1),
    waterLiters: round(grossLiters * waterFactor, 1),
    waterGallons: round((grossLiters * waterFactor) / LITERS_PER_US_GALLON, 1),
  }
}

export const TANK_TYPES = [
  {
    id: 'freshwater',
    label: 'Freshwater community',
    parameters: [
      { id: 'ph', label: 'pH', min: 6.5, max: 7.8, unit: 'pH' },
      { id: 'ammonia', label: 'Ammonia', min: 0, max: 0.25, unit: 'ppm', warnAbove: 0 },
      { id: 'nitrite', label: 'Nitrite', min: 0, max: 0.25, unit: 'ppm', warnAbove: 0 },
      { id: 'nitrate', label: 'Nitrate', min: 0, max: 40, unit: 'ppm' },
      { id: 'temperature', label: 'Temperature', min: 72, max: 78, unit: '°F' },
      { id: 'gh', label: 'General hardness (GH)', min: 4, max: 8, unit: 'dGH' },
      { id: 'kh', label: 'Carbonate hardness (KH)', min: 3, max: 8, unit: 'dKH' },
    ],
  },
  {
    id: 'planted',
    label: 'Planted freshwater',
    parameters: [
      { id: 'ph', label: 'pH', min: 6, max: 7.5, unit: 'pH' },
      { id: 'ammonia', label: 'Ammonia', min: 0, max: 0.25, unit: 'ppm', warnAbove: 0 },
      { id: 'nitrite', label: 'Nitrite', min: 0, max: 0.25, unit: 'ppm', warnAbove: 0 },
      { id: 'nitrate', label: 'Nitrate', min: 5, max: 20, unit: 'ppm' },
      { id: 'temperature', label: 'Temperature', min: 72, max: 78, unit: '°F' },
      { id: 'gh', label: 'General hardness (GH)', min: 3, max: 8, unit: 'dGH' },
      { id: 'kh', label: 'Carbonate hardness (KH)', min: 2, max: 6, unit: 'dKH' },
    ],
  },
  {
    id: 'reef',
    label: 'Reef / saltwater',
    parameters: [
      { id: 'ph', label: 'pH', min: 8.1, max: 8.4, unit: 'pH' },
      { id: 'ammonia', label: 'Ammonia', min: 0, max: 0.1, unit: 'ppm', warnAbove: 0 },
      { id: 'nitrite', label: 'Nitrite', min: 0, max: 0.1, unit: 'ppm', warnAbove: 0 },
      { id: 'nitrate', label: 'Nitrate', min: 0, max: 10, unit: 'ppm' },
      { id: 'temperature', label: 'Temperature', min: 76, max: 80, unit: '°F' },
      { id: 'salinity', label: 'Specific gravity', min: 1.023, max: 1.025, unit: 'SG' },
      { id: 'alkalinity', label: 'Alkalinity', min: 8, max: 12, unit: 'dKH' },
      { id: 'calcium', label: 'Calcium', min: 380, max: 450, unit: 'ppm' },
      { id: 'magnesium', label: 'Magnesium', min: 1250, max: 1350, unit: 'ppm' },
    ],
  },
  {
    id: 'brackish',
    label: 'Brackish',
    parameters: [
      { id: 'ph', label: 'pH', min: 7.5, max: 8.2, unit: 'pH' },
      { id: 'ammonia', label: 'Ammonia', min: 0, max: 0.25, unit: 'ppm', warnAbove: 0 },
      { id: 'nitrite', label: 'Nitrite', min: 0, max: 0.25, unit: 'ppm', warnAbove: 0 },
      { id: 'nitrate', label: 'Nitrate', min: 0, max: 20, unit: 'ppm' },
      { id: 'temperature', label: 'Temperature', min: 74, max: 80, unit: '°F' },
      { id: 'salinity', label: 'Specific gravity', min: 1.005, max: 1.02, unit: 'SG' },
    ],
  },
]

export function getTankType(id) {
  const type = TANK_TYPES.find((item) => item.id === id)
  if (!type) throw new Error('Unknown tank type')
  return type
}

export function getParameter(tankTypeId, parameterId) {
  const type = getTankType(tankTypeId)
  const parameter = type.parameters.find((item) => item.id === parameterId)
  if (!parameter) throw new Error('Unknown parameter for this tank type')
  return parameter
}

export function checkParameter(tankTypeId, parameterId, value) {
  const parameter = getParameter(tankTypeId, parameterId)
  const reading = finiteNumber(value, 'Reading')

  let status = 'in-range'
  if (reading < parameter.min) status = 'low'
  else if (reading > parameter.max) status = 'high'

  const caution =
    status === 'in-range' &&
    typeof parameter.warnAbove === 'number' &&
    reading > parameter.warnAbove

  // 'Ammonia' -> 'ammonia', but 'pH' and '(GH)' keep their capitals.
  const name = parameter.label.replace(/^[A-Z](?=[a-z])/, (letter) => letter.toLowerCase())
  const messages = {
    low: `Below the broad reference range for ${name}.`,
    high: `Above the broad reference range for ${name}.`,
    caution: `Within the broad reference range, but this reading is best kept at ${parameter.warnAbove}.`,
    good: `Within the broad reference range for ${name}.`,
  }

  return {
    parameter: parameter.label,
    unit: parameter.unit,
    min: parameter.min,
    max: parameter.max,
    status,
    caution,
    message: messages[caution ? 'caution' : status],
  }
}

export const FISH_PRESETS = [
  { id: 'betta', name: 'Betta', lengthIn: 2.5, minTankGallons: 5 },
  { id: 'neon-tetra', name: 'Neon tetra', lengthIn: 1.25, minTankGallons: 10 },
  { id: 'guppy', name: 'Guppy', lengthIn: 1.5, minTankGallons: 5 },
  { id: 'corydoras', name: 'Corydoras', lengthIn: 2, minTankGallons: 10 },
  { id: 'angelfish', name: 'Angelfish', lengthIn: 4, minTankGallons: 20 },
  { id: 'fancy-goldfish', name: 'Fancy goldfish', lengthIn: 4, minTankGallons: 20 },
  { id: 'custom', name: 'Custom fish', lengthIn: null, minTankGallons: null },
]

function resolveFishLength(row) {
  const preset = FISH_PRESETS.find((item) => item.id === row?.presetId)
  if (!preset) throw new Error('Unknown fish selection')
  if (preset.id === 'custom') {
    return positiveNumber(row.lengthIn, 'Custom adult length')
  }
  return preset.lengthIn
}

export function stockingAssessment(tankVolume, rows) {
  const gallons = positiveNumber(tankVolume, 'Tank volume')
  if (!Array.isArray(rows) || rows.length === 0) {
    throw new Error('Add at least one fish')
  }

  let totalInches = 0
  const warnings = []

  for (const row of rows) {
    const count = positiveNumber(row.count, 'Fish count')
    if (!Number.isInteger(count)) throw new Error('Fish count must be a whole number')

    const length = resolveFishLength(row)
    totalInches += length * count

    const preset = FISH_PRESETS.find((item) => item.id === row.presetId)
    if (
      preset?.minTankGallons &&
      gallons < preset.minTankGallons &&
      !warnings.includes(preset.name)
    ) {
      warnings.push(`${preset.name} is usually better in at least ${preset.minTankGallons} gallons.`)
    }
  }

  const guidelineInches = round(gallons, 1)
  const conservativeInches = round(gallons * 0.75, 1)

  let status = 'light'
  if (totalInches > guidelineInches) status = 'over-guideline'
  else if (totalInches > conservativeInches) status = 'within-guideline'

  return {
    totalInches: round(totalInches, 1),
    guidelineInches,
    conservativeInches,
    status,
    warnings,
  }
}

export function checkCycle({ ammonia, nitrite, nitrate, days, mode = 'fishless' }) {
  const nh3 = finiteNumber(ammonia, 'Ammonia')
  const no2 = finiteNumber(nitrite, 'Nitrite')
  const no3 = finiteNumber(nitrate, 'Nitrate')
  const elapsed = finiteNumber(days, 'Days cycling')

  if ([nh3, no2, no3].some((value) => value < 0)) {
    throw new Error('Readings cannot be negative')
  }
  if (elapsed < 0) throw new Error('Days cycling cannot be negative')

  const isFishIn = mode === 'fish-in'
  let stage
  let headline
  let guidance
  const flags = []

  if (nh3 > 1 || no2 > 1) {
    stage = 'active-cycle'
    headline = 'The cycle is still working hard'
    guidance = isFishIn
      ? 'With fish in the tank, do a partial water change now to bring ammonia and nitrite down, then keep testing daily. Do not add more fish.'
      : 'Do not add fish. Keep the ammonia source available and keep testing; a mature cycle should process this within a few days to a couple of weeks.'
    if (nh3 > 1) flags.push('Ammonia is high.')
    if (no2 > 1) flags.push('Nitrite is high.')
  } else if (nh3 > 0.25 || no2 > 0.25) {
    stage = 'finishing-cycle'
    headline = 'Getting close, but not stable yet'
    guidance = 'Wait until both ammonia and nitrite read 0 ppm for several days in a row. Add fish gradually after that, not all at once.'
    if (nh3 > 0.25) flags.push('Ammonia is still detectable.')
    if (no2 > 0.25) flags.push('Nitrite is still detectable.')
  } else if (nh3 <= 0.05 && no2 <= 0.05 && no3 >= 5 && elapsed >= 7) {
    stage = 'established-looking'
    headline = 'This pattern looks like an established cycle'
    guidance = 'Ammonia and nitrite are at or near zero while nitrate is present. That is consistent with a mature biofilter. Confirm stable readings for a few more days, then add fish gradually.'
  } else if (elapsed < 7) {
    stage = 'early-cycle'
    headline = 'Too early to judge'
    guidance = 'Most cycles need more than a week. Keep testing daily and do not use zero readings alone as proof that the tank is ready.'
  } else {
    stage = 'inconclusive'
    headline = 'Not enough evidence of a finished cycle'
    guidance = 'Zero ammonia and nitrite with little or no nitrate can mean no ammonia source, a very new cycle, or a test problem. Verify your test kit and the ammonia source before stocking.'
    flags.push('Nitrate is low for a tank that has been running this long.')
  }

  return { stage, headline, guidance, flags }
}
