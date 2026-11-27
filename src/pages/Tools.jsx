import { useState } from 'react'
import { usePageMeta } from '../hooks/usePageMeta'
import {
  FISH_PRESETS,
  TANK_TYPES,
  calculateMedicationDose,
  calculateTankVolume,
  calculateWaterChange,
  checkCycle,
  checkParameter,
  getTankType,
  round,
  stockingAssessment,
  toGallons,
} from '../services/aquariumTools'

const inputClass =
  'w-full px-4 py-3 rounded-lg border border-gray-200 bg-white text-gray-900 text-sm focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent'
const selectClass = inputClass

const tools = [
  { id: 'water-change', label: 'Water Change' },
  { id: 'medication', label: 'Medication' },
  { id: 'parameter', label: 'Parameter Checker' },
  { id: 'volume', label: 'Tank Volume' },
  { id: 'stocking', label: 'Stocking Check' },
  { id: 'cycle', label: 'Cycle Checker' },
]

const volumeLabels = {
  gallons: 'gal',
  imperial: 'imp. gal',
  liters: 'L',
}

function ToolTabs({ active, onChange }) {
  return (
    <div className="flex flex-wrap justify-center gap-2 mb-10">
      {tools.map((tool) => (
        <button
          key={tool.id}
          type="button"
          onClick={() => onChange(tool.id)}
          className={`px-4 py-2.5 rounded-lg text-sm font-medium transition-colors ${
            active === tool.id
              ? 'bg-primary-600 text-white shadow-lg shadow-primary-600/20'
              : 'bg-white text-gray-600 border border-gray-200 hover:border-teal-300 hover:text-teal-600'
          }`}
        >
          {tool.label}
        </button>
      ))}
    </div>
  )
}

function Field({ label, children, hint }) {
  return (
    <div>
      <label className="block text-sm font-medium text-gray-700 mb-2">{label}</label>
      {children}
      {hint && <p className="mt-2 text-xs text-gray-500">{hint}</p>}
    </div>
  )
}

function ResultCard({ title, tone = 'green', children }) {
  const tones = {
    green: 'bg-green-50 border-green-200 text-green-800',
    amber: 'bg-amber-50 border-amber-200 text-amber-800',
    red: 'bg-red-50 border-red-200 text-red-800',
  }

  return (
    <div className={`mt-8 p-6 border rounded-xl ${tones[tone]}`}>
      <h3 className="text-lg font-semibold mb-3">{title}</h3>
      <div className="text-sm leading-relaxed">{children}</div>
    </div>
  )
}

function ErrorNote({ message }) {
  if (!message) return null
  return (
    <div className="mt-6 p-4 bg-red-50 border border-red-200 text-red-700 rounded-lg text-sm">
      {message}
    </div>
  )
}

function WaterChangeCalculator() {
  const [volume, setVolume] = useState('')
  const [unit, setUnit] = useState('gallons')
  const [changePercent, setChangePercent] = useState(20)
  const [result, setResult] = useState(null)
  const [error, setError] = useState('')

  const handleSubmit = (e) => {
    e.preventDefault()
    try {
      setResult({
        amount: calculateWaterChange(volume, changePercent),
        unit,
      })
      setError('')
    } catch (err) {
      setResult(null)
      setError(err.message)
    }
  }

  return (
    <form onSubmit={handleSubmit} className="bg-white rounded-xl border border-gray-100 p-8">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6">
        <Field label="Tank Volume">
          <div className="flex gap-2">
            <input
              type="number"
              step="0.1"
              min="0.1"
              value={volume}
              onChange={(e) => setVolume(e.target.value)}
              className={inputClass}
              placeholder="e.g. 55"
              required
            />
            <select value={unit} onChange={(e) => setUnit(e.target.value)} className={selectClass}>
              <option value="gallons">US Gallons</option>
              <option value="imperial">Imperial Gallons</option>
              <option value="liters">Liters</option>
            </select>
          </div>
        </Field>
        <Field label="Change Percentage">
          <input
            type="number"
            step="1"
            min="1"
            max="100"
            value={changePercent}
            onChange={(e) => setChangePercent(e.target.value)}
            className={inputClass}
            required
          />
        </Field>
      </div>
      <button type="submit" className="w-full px-8 py-3.5 rounded-lg bg-primary-600 text-white font-semibold text-sm hover:bg-primary-700 transition-colors shadow-lg shadow-primary-600/25">
        Calculate water change
      </button>

      {result && (
        <ResultCard title="Result">
          Change <strong>{result.amount} {volumeLabels[result.unit]}</strong> of water.
          <p className="mt-3 text-xs">
            For routine maintenance, stay near 10–30% unless you know why a larger change is needed.
          </p>
        </ResultCard>
      )}
      <ErrorNote message={error} />
    </form>
  )
}

function MedicationCalculator() {
  const [volume, setVolume] = useState('')
  const [unit, setUnit] = useState('gallons')
  const [dosagePerGallon, setDosagePerGallon] = useState('')
  const [medicationConcentration, setMedicationConcentration] = useState('')
  const [result, setResult] = useState(null)
  const [error, setError] = useState('')

  const handleSubmit = (e) => {
    e.preventDefault()
    try {
      setResult({
        dose: calculateMedicationDose(volume, unit, dosagePerGallon),
        concentration: medicationConcentration,
      })
      setError('')
    } catch (err) {
      setResult(null)
      setError(err.message)
    }
  }

  return (
    <form onSubmit={handleSubmit} className="bg-white rounded-xl border border-gray-100 p-8">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6">
        <Field label="Tank Volume">
          <div className="flex gap-2">
            <input
              type="number"
              step="0.1"
              min="0.1"
              value={volume}
              onChange={(e) => setVolume(e.target.value)}
              className={inputClass}
              placeholder="e.g. 55"
              required
            />
            <select value={unit} onChange={(e) => setUnit(e.target.value)} className={selectClass}>
              <option value="gallons">US Gallons</option>
              <option value="imperial">Imperial Gallons</option>
              <option value="liters">Liters</option>
            </select>
          </div>
        </Field>
        <Field label="Dose per US Gallon (ml)" hint="Use the label dose. This tool converts your tank volume first.">
          <input
            type="number"
            step="0.01"
            min="0.01"
            value={dosagePerGallon}
            onChange={(e) => setDosagePerGallon(e.target.value)}
            className={inputClass}
            placeholder="e.g. 5"
            required
          />
        </Field>
      </div>
      <div className="mb-6">
        <Field label="Medication Concentration (optional)" hint="Recorded for your notes only; it does not change the calculation.">
          <input
            type="text"
            value={medicationConcentration}
            onChange={(e) => setMedicationConcentration(e.target.value)}
            className={inputClass}
            placeholder="e.g. 100 mg/ml"
          />
        </Field>
      </div>
      <button type="submit" className="w-full px-8 py-3.5 rounded-lg bg-primary-600 text-white font-semibold text-sm hover:bg-primary-700 transition-colors shadow-lg shadow-primary-600/25">
        Calculate dosage
      </button>

      {result && (
        <ResultCard title="Result">
          Total dose: <strong>{result.dose} ml</strong>
          {result.concentration && <p className="mt-2">Concentration noted: {result.concentration}</p>}
          <p className="mt-3 text-xs">
            Always read the product label, remove activated carbon/UV if directed, and never mix medications without advice.
          </p>
        </ResultCard>
      )}
      <ErrorNote message={error} />
    </form>
  )
}

function ParameterChecker() {
  const [tankType, setTankType] = useState(TANK_TYPES[0].id)
  const [parameterId, setParameterId] = useState(TANK_TYPES[0].parameters[0].id)
  const [value, setValue] = useState('')
  const [result, setResult] = useState(null)
  const [error, setError] = useState('')

  const parameters = getTankType(tankType).parameters

  const handleTankTypeChange = (nextType) => {
    setTankType(nextType)
    setParameterId(getTankType(nextType).parameters[0].id)
    setValue('')
    setResult(null)
    setError('')
  }

  const handleSubmit = (e) => {
    e.preventDefault()
    try {
      setResult(checkParameter(tankType, parameterId, value))
      setError('')
    } catch (err) {
      setResult(null)
      setError(err.message)
    }
  }

  const tone = result
    ? result.status === 'in-range'
      ? result.caution
        ? 'amber'
        : 'green'
      : 'red'
    : 'green'

  return (
    <form onSubmit={handleSubmit} className="bg-white rounded-xl border border-gray-100 p-8">
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-6">
        <Field label="Tank Type">
          <select
            value={tankType}
            onChange={(e) => handleTankTypeChange(e.target.value)}
            className={selectClass}
          >
            {TANK_TYPES.map((type) => (
              <option key={type.id} value={type.id}>{type.label}</option>
            ))}
          </select>
        </Field>
        <Field label="Parameter">
          <select
            value={parameterId}
            onChange={(e) => setParameterId(e.target.value)}
            className={selectClass}
          >
            {parameters.map((parameter) => (
              <option key={parameter.id} value={parameter.id}>{parameter.label}</option>
            ))}
          </select>
        </Field>
        <Field label="Your Reading">
          <input
            type="number"
            step="any"
            value={value}
            onChange={(e) => setValue(e.target.value)}
            className={inputClass}
            placeholder="e.g. 7.2"
            required
          />
        </Field>
      </div>
      <button type="submit" className="w-full px-8 py-3.5 rounded-lg bg-primary-600 text-white font-semibold text-sm hover:bg-primary-700 transition-colors shadow-lg shadow-primary-600/25">
        Check reading
      </button>

      {result && (
        <ResultCard title={`${result.parameter}: ${result.status === 'in-range' ? (result.caution ? 'Caution' : 'In range') : result.status}`} tone={tone}>
          <p>{result.message}</p>
          <p className="mt-2 font-medium">
            Broad reference range: {result.min}–{result.max} {result.unit}
          </p>
        </ResultCard>
      )}
      <ErrorNote message={error} />
      <p className="mt-6 text-xs text-gray-500">
        Ranges are broad starting points. Individual species, local water, and mature setups can differ. Test with a reliable kit and track trends, not just one reading.
      </p>
    </form>
  )
}

function TankVolumeCalculator() {
  const [length, setLength] = useState('')
  const [width, setWidth] = useState('')
  const [height, setHeight] = useState('')
  const [dimensionUnit, setDimensionUnit] = useState('inches')
  const [displacementPercent, setDisplacementPercent] = useState(10)
  const [result, setResult] = useState(null)
  const [error, setError] = useState('')

  const handleSubmit = (e) => {
    e.preventDefault()
    try {
      setResult(calculateTankVolume({ length, width, height, dimensionUnit, displacementPercent }))
      setError('')
    } catch (err) {
      setResult(null)
      setError(err.message)
    }
  }

  return (
    <form onSubmit={handleSubmit} className="bg-white rounded-xl border border-gray-100 p-8">
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-6">
        <Field label="Length">
          <input type="number" step="0.1" min="0.1" value={length} onChange={(e) => setLength(e.target.value)} className={inputClass} required />
        </Field>
        <Field label="Width / Depth">
          <input type="number" step="0.1" min="0.1" value={width} onChange={(e) => setWidth(e.target.value)} className={inputClass} required />
        </Field>
        <Field label="Height">
          <input type="number" step="0.1" min="0.1" value={height} onChange={(e) => setHeight(e.target.value)} className={inputClass} required />
        </Field>
      </div>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6">
        <Field label="Measurement Unit">
          <select value={dimensionUnit} onChange={(e) => setDimensionUnit(e.target.value)} className={selectClass}>
            <option value="inches">Inches</option>
            <option value="cm">Centimeters</option>
          </select>
        </Field>
        <Field label="Substrate & Decor Displacement" hint="10% is a reasonable starting estimate for a decorated tank.">
          <select value={displacementPercent} onChange={(e) => setDisplacementPercent(e.target.value)} className={selectClass}>
            <option value={0}>0% — empty tank</option>
            <option value={10}>10% — light decor</option>
            <option value={15}>15% — substrate + rock</option>
            <option value={20}>20% — heavily scaped</option>
          </select>
        </Field>
      </div>
      <button type="submit" className="w-full px-8 py-3.5 rounded-lg bg-primary-600 text-white font-semibold text-sm hover:bg-primary-700 transition-colors shadow-lg shadow-primary-600/25">
        Calculate volume
      </button>

      {result && (
        <ResultCard title="Result">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <p className="text-xs uppercase tracking-wide opacity-70">Gross volume</p>
              <p className="text-lg font-semibold">{result.grossGallons} gal / {result.grossLiters} L</p>
            </div>
            <div>
              <p className="text-xs uppercase tracking-wide opacity-70">Estimated water volume</p>
              <p className="text-lg font-semibold">{result.waterGallons} gal / {result.waterLiters} L</p>
            </div>
          </div>
          <p className="mt-4 text-xs">
            Gross volume assumes an empty rectangle. Water volume subtracts the displacement estimate you chose.
          </p>
        </ResultCard>
      )}
      <ErrorNote message={error} />
    </form>
  )
}

function StockingCalculator() {
  const [volume, setVolume] = useState('20')
  const [unit, setUnit] = useState('gallons')
  const [rows, setRows] = useState([
    { id: 1, presetId: 'neon-tetra', count: 6, lengthIn: '' },
  ])
  const [result, setResult] = useState(null)
  const [error, setError] = useState('')

  const updateRow = (id, patch) => {
    setRows((current) => current.map((row) => (row.id === id ? { ...row, ...patch } : row)))
  }

  const addRow = () => {
    setRows((current) => [
      ...current,
      { id: Date.now(), presetId: 'neon-tetra', count: 1, lengthIn: '' },
    ])
  }

  const removeRow = (id) => {
    setRows((current) => (current.length === 1 ? current : current.filter((row) => row.id !== id)))
  }

  const handleSubmit = (e) => {
    e.preventDefault()
    try {
      setResult(stockingAssessment(toGallons(volume, unit), rows))
      setError('')
    } catch (err) {
      setResult(null)
      setError(err.message)
    }
  }

  const statusLabels = {
    light: 'Light stocking',
    'within-guideline': 'Within the old 1 inch/gallon guide',
    'over-guideline': 'Over the old 1 inch/gallon guide',
  }
  const statusTones = {
    light: 'green',
    'within-guideline': 'amber',
    'over-guideline': 'red',
  }

  return (
    <form onSubmit={handleSubmit} className="bg-white rounded-xl border border-gray-100 p-8">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6">
        <Field label="Tank Volume">
          <div className="flex gap-2">
            <input type="number" step="0.1" min="0.1" value={volume} onChange={(e) => setVolume(e.target.value)} className={inputClass} required />
            <select value={unit} onChange={(e) => setUnit(e.target.value)} className={selectClass}>
              <option value="gallons">US Gallons</option>
              <option value="imperial">Imperial Gallons</option>
              <option value="liters">Liters</option>
            </select>
          </div>
        </Field>
        <Field label="Adult Length Basis" hint="Use adult size, not the size your fish is today.">
          <p className="text-sm text-gray-600 pt-3">Preset lengths are built in; choose Custom for your own.</p>
        </Field>
      </div>

      <div className="space-y-4 mb-6">
        {rows.map((row) => (
          <div key={row.id} className="grid grid-cols-1 md:grid-cols-[1fr_120px_1fr_auto] gap-3 items-end p-4 bg-gray-50 rounded-lg">
            <Field label="Fish">
              <select
                value={row.presetId}
                onChange={(e) => updateRow(row.id, { presetId: e.target.value, lengthIn: '' })}
                className={selectClass}
              >
                {FISH_PRESETS.map((fish) => (
                  <option key={fish.id} value={fish.id}>{fish.name}</option>
                ))}
              </select>
            </Field>
            <Field label="Count">
              <input
                type="number"
                min="1"
                step="1"
                value={row.count}
                onChange={(e) => updateRow(row.id, { count: e.target.value })}
                className={inputClass}
              />
            </Field>
            <Field label="Adult Length (inches)">
              {row.presetId === 'custom' ? (
                <input
                  type="number"
                  min="0.1"
                  step="0.1"
                  value={row.lengthIn}
                  onChange={(e) => updateRow(row.id, { lengthIn: e.target.value })}
                  className={inputClass}
                  placeholder="e.g. 3"
                  required
                />
              ) : (
                <p className="text-sm text-gray-500 pt-3">
                  {FISH_PRESETS.find((fish) => fish.id === row.presetId)?.lengthIn} in each
                </p>
              )}
            </Field>
            <button
              type="button"
              onClick={() => removeRow(row.id)}
              disabled={rows.length === 1}
              className="px-3 py-3 text-sm text-red-600 hover:text-red-700 disabled:text-gray-300 disabled:cursor-not-allowed"
            >
              Remove
            </button>
          </div>
        ))}
      </div>

      <div className="flex flex-col sm:flex-row gap-3 mb-6">
        <button type="button" onClick={addRow} className="px-5 py-3 rounded-lg border border-gray-200 text-sm font-medium text-gray-700 hover:border-teal-300 hover:text-teal-600">
          + Add fish
        </button>
        <button type="submit" className="flex-1 px-8 py-3.5 rounded-lg bg-primary-600 text-white font-semibold text-sm hover:bg-primary-700 transition-colors shadow-lg shadow-primary-600/25">
          Check stocking
        </button>
      </div>

      {result && (
        <ResultCard title={statusLabels[result.status]} tone={statusTones[result.status]}>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-4">
            <div>
              <p className="text-xs uppercase tracking-wide opacity-70">Planned fish length</p>
              <p className="text-lg font-semibold">{result.totalInches} in</p>
            </div>
            <div>
              <p className="text-xs uppercase tracking-wide opacity-70">Conservative target</p>
              <p className="text-lg font-semibold">{result.conservativeInches} in</p>
            </div>
            <div>
              <p className="text-xs uppercase tracking-wide opacity-70">Old 1 in/gal guide</p>
              <p className="text-lg font-semibold">{result.guidelineInches} in</p>
            </div>
          </div>
          {result.warnings.length > 0 && (
            <ul className="list-disc pl-5 space-y-1 mb-3">
              {result.warnings.map((warning) => <li key={warning}>{warning}</li>)}
            </ul>
          )}
          <p className="text-xs">
            This rule ignores body shape, waste output, filtration, territorial behavior, and adult growth. Treat it as a rough ceiling, not a guarantee.
          </p>
        </ResultCard>
      )}
      <ErrorNote message={error} />
    </form>
  )
}

function CycleChecker() {
  const [ammonia, setAmmonia] = useState('')
  const [nitrite, setNitrite] = useState('')
  const [nitrate, setNitrate] = useState('')
  const [days, setDays] = useState('')
  const [mode, setMode] = useState('fishless')
  const [result, setResult] = useState(null)
  const [error, setError] = useState('')

  const handleSubmit = (e) => {
    e.preventDefault()
    try {
      setResult(checkCycle({ ammonia, nitrite, nitrate, days, mode }))
      setError('')
    } catch (err) {
      setResult(null)
      setError(err.message)
    }
  }

  const stageTones = {
    'active-cycle': 'red',
    'finishing-cycle': 'amber',
    'established-looking': 'green',
    'early-cycle': 'amber',
    inconclusive: 'amber',
  }

  return (
    <form onSubmit={handleSubmit} className="bg-white rounded-xl border border-gray-100 p-8">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6">
        <Field label="Cycle Type">
          <select value={mode} onChange={(e) => setMode(e.target.value)} className={selectClass}>
            <option value="fishless">Fishless cycle</option>
            <option value="fish-in">Fish-in cycle</option>
          </select>
        </Field>
        <Field label="Days Since Setup">
          <input type="number" min="0" step="1" value={days} onChange={(e) => setDays(e.target.value)} className={inputClass} placeholder="e.g. 14" required />
        </Field>
        <Field label="Ammonia (ppm)">
          <input type="number" min="0" step="any" value={ammonia} onChange={(e) => setAmmonia(e.target.value)} className={inputClass} placeholder="e.g. 0" required />
        </Field>
        <Field label="Nitrite (ppm)">
          <input type="number" min="0" step="any" value={nitrite} onChange={(e) => setNitrite(e.target.value)} className={inputClass} placeholder="e.g. 0" required />
        </Field>
        <Field label="Nitrate (ppm)">
          <input type="number" min="0" step="any" value={nitrate} onChange={(e) => setNitrate(e.target.value)} className={inputClass} placeholder="e.g. 10" required />
        </Field>
      </div>
      <button type="submit" className="w-full px-8 py-3.5 rounded-lg bg-primary-600 text-white font-semibold text-sm hover:bg-primary-700 transition-colors shadow-lg shadow-primary-600/25">
        Check cycle
      </button>

      {result && (
        <ResultCard title={result.headline} tone={stageTones[result.stage]}>
          <p>{result.guidance}</p>
          {result.flags.length > 0 && (
            <ul className="list-disc pl-5 mt-3 space-y-1">
              {result.flags.map((flag) => <li key={flag}>{flag}</li>)}
            </ul>
          )}
        </ResultCard>
      )}
      <ErrorNote message={error} />
      <p className="mt-6 text-xs text-gray-500">
        No calculator can prove a tank is safe. A cycled tank should keep ammonia and nitrite at 0 ppm for several consecutive days with reliable tests. Add fish gradually and keep testing.
      </p>
    </form>
  )
}

export default function Tools() {
  const [activeTool, setActiveTool] = useState('water-change')

  usePageMeta({
    title: 'Aquarium Tools | Easy Aquatix',
    description: 'Free aquarium calculators for water changes, medication dosing, parameter ranges, tank volume, stocking checks, and nitrogen-cycle staging.',
  })

  return (
    <div>
      <section className="bg-gradient-to-br from-[#0a1628] via-[#0e2a4a] to-[#0f3a5a] text-white py-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <h1 className="text-4xl sm:text-5xl font-bold tracking-tight">Aquarium Tools</h1>
          <p className="mt-4 text-lg text-primary-100 max-w-2xl mx-auto">
            Fast, practical calculators for the numbers that come up while keeping an aquarium.
          </p>
        </div>
      </section>

      <section className="py-16">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
          <ToolTabs active={activeTool} onChange={setActiveTool} />

          {activeTool === 'water-change' && <WaterChangeCalculator />}
          {activeTool === 'medication' && <MedicationCalculator />}
          {activeTool === 'parameter' && <ParameterChecker />}
          {activeTool === 'volume' && <TankVolumeCalculator />}
          {activeTool === 'stocking' && <StockingCalculator />}
          {activeTool === 'cycle' && <CycleChecker />}

          <div className="mt-12 p-6 bg-gray-50 border border-gray-100 rounded-xl">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">Volume Conversion Reference</h3>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm text-gray-600">
              <div className="p-3 bg-white rounded-lg">
                <p className="font-medium">1 US Gallon</p>
                <p>= 3.785 Liters</p>
                <p>= 0.833 Imperial Gallons</p>
              </div>
              <div className="p-3 bg-white rounded-lg">
                <p className="font-medium">1 Imperial Gallon</p>
                <p>= 4.546 Liters</p>
                <p>= 1.201 US Gallons</p>
              </div>
              <div className="p-3 bg-white rounded-lg">
                <p className="font-medium">1 Liter</p>
                <p>= 0.264 US Gallons</p>
                <p>= 0.220 Imperial Gallons</p>
              </div>
              <div className="p-3 bg-white rounded-lg">
                <p className="font-medium">Common Sizes</p>
                <p>10 gal = 37.9 L</p>
                <p>55 gal = 208 L</p>
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  )
}
