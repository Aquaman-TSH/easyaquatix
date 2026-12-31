import test from 'node:test'
import assert from 'node:assert/strict'
import {
  TANK_TYPES,
  calculateMedicationDose,
  calculateTankVolume,
  calculateWaterChange,
  checkCycle,
  checkParameter,
  round,
  stockingAssessment,
  toGallons,
} from '../src/services/aquariumTools.js'

test('toGallons handles US gallons, imperial gallons and liters', () => {
  assert.equal(toGallons(10, 'gallons'), 10)
  assert.equal(round(toGallons(1, 'imperial'), 5), 1.20095)
  assert.equal(round(toGallons(3.78541, 'liters'), 5), 1)
})

test('toGallons rejects negative volume', () => {
  assert.throws(() => toGallons(-1, 'gallons'), /cannot be negative/)
})

test('water change and medication dose use the tank volume correctly', () => {
  assert.equal(calculateWaterChange(10, 25), 2.5)
  assert.equal(calculateMedicationDose(37.8541, 'liters', 1), 10)
  assert.equal(calculateMedicationDose(10, 'gallons', 2.5), 25)
})

test('tank volume converts inches and subtracts displacement', () => {
  const result = calculateTankVolume({
    length: 20,
    width: 10,
    height: 12,
    dimensionUnit: 'inches',
    displacementPercent: 10,
  })

  assert.equal(result.grossLiters, 39.3)
  assert.equal(result.grossGallons, 10.4)
  assert.equal(result.waterLiters, 35.4)
  assert.equal(result.waterGallons, 9.4)
})

test('tank volume converts centimeters', () => {
  const result = calculateTankVolume({
    length: 50,
    width: 25,
    height: 30,
    dimensionUnit: 'cm',
    displacementPercent: 0,
  })

  assert.equal(result.grossLiters, 37.5)
  assert.equal(result.grossGallons, 9.9)
})

test('tank volume rejects impossible displacement and dimensions', () => {
  assert.throws(
    () => calculateTankVolume({ length: 20, width: 10, height: 12, displacementPercent: 60 }),
    /between 0% and 50%/
  )
  assert.throws(
    () => calculateTankVolume({ length: 0, width: 10, height: 12 }),
    /greater than zero/
  )
})

test('parameter checker flags high and low readings', () => {
  assert.equal(checkParameter('reef', 'ph', 8.2).status, 'in-range')
  assert.equal(checkParameter('reef', 'ph', 8.5).status, 'high')
  assert.equal(checkParameter('freshwater', 'nitrate', 50).status, 'high')
  assert.equal(checkParameter('planted', 'nitrate', 2).status, 'low')
})

test('parameter checker separates ideal-zero readings from broad ranges', () => {
  const result = checkParameter('freshwater', 'ammonia', 0.1)
  assert.equal(result.status, 'in-range')
  assert.equal(result.caution, true)
  assert.match(result.message, /best kept at 0/)
})

test('parameter checker spells the reading the way hobbyists do', () => {
  assert.equal(checkParameter('freshwater', 'ph', 8.4).message, 'Above the broad reference range for pH.')
  assert.equal(checkParameter('freshwater', 'gh', 2).message, 'Below the broad reference range for general hardness (GH).')
  assert.equal(checkParameter('freshwater', 'nitrate', 90).message, 'Above the broad reference range for nitrate.')
})

test('parameter checker rejects unknown tank types and parameters', () => {
  assert.throws(() => checkParameter('pond', 'ph', 7), /Unknown tank type/)
  assert.throws(() => checkParameter('reef', 'gh', 7), /Unknown parameter/)
})

test('every tank type has valid, ordered parameter ranges', () => {
  assert.equal(TANK_TYPES.length, 4)
  for (const type of TANK_TYPES) {
    const ids = type.parameters.map((parameter) => parameter.id)
    assert.equal(new Set(ids).size, ids.length, `${type.id} has duplicate parameter ids`)
    for (const parameter of type.parameters) {
      assert.ok(parameter.min < parameter.max, `${type.id}.${parameter.id} has an empty range`)
      assert.ok(parameter.label && parameter.unit, `${type.id}.${parameter.id} lacks display data`)
    }
  }
})

test('stocking checker treats 0.75 inch per gallon as a conservative target', () => {
  const result = stockingAssessment(20, [{ presetId: 'neon-tetra', count: 10 }])
  assert.equal(result.totalInches, 12.5)
  assert.equal(result.conservativeInches, 15)
  assert.equal(result.guidelineInches, 20)
  assert.equal(result.status, 'light')
})

test('stocking checker flags fish over the old one-inch-per-gallon guide', () => {
  const result = stockingAssessment(20, [{ presetId: 'neon-tetra', count: 20 }])
  assert.equal(result.totalInches, 25)
  assert.equal(result.status, 'over-guideline')
})

test('stocking checker warns about minimum tank size and supports custom fish', () => {
  const result = stockingAssessment(10, [
    { presetId: 'fancy-goldfish', count: 1 },
    { presetId: 'custom', count: 2, lengthIn: 3 },
  ])

  assert.equal(result.totalInches, 10)
  assert.ok(result.warnings.some((warning) => warning.includes('Fancy goldfish')))
})

test('stocking checker rejects empty or fractional fish counts', () => {
  assert.throws(() => stockingAssessment(20, []), /at least one fish/)
  assert.throws(
    () => stockingAssessment(20, [{ presetId: 'guppy', count: 1.5 }]),
    /whole number/
  )
})

test('cycle checker recognizes an established-looking tank', () => {
  const result = checkCycle({ ammonia: 0, nitrite: 0, nitrate: 15, days: 21, mode: 'fishless' })
  assert.equal(result.stage, 'established-looking')
  assert.equal(result.flags.length, 0)
})

test('cycle checker separates active, finishing and early cycles', () => {
  assert.equal(
    checkCycle({ ammonia: 2, nitrite: 0.1, nitrate: 5, days: 10 }).stage,
    'active-cycle'
  )
  assert.equal(
    checkCycle({ ammonia: 0.1, nitrite: 0.4, nitrate: 10, days: 14 }).stage,
    'finishing-cycle'
  )
  assert.equal(checkCycle({ ammonia: 0, nitrite: 0, nitrate: 0, days: 3 }).stage, 'early-cycle')
})

test('cycle checker gives fish-in water-change guidance when ammonia is high', () => {
  const result = checkCycle({ ammonia: 2, nitrite: 2, nitrate: 5, days: 10, mode: 'fish-in' })
  assert.match(result.guidance, /partial water change/)
})

test('cycle checker rejects negative readings', () => {
  assert.throws(
    () => checkCycle({ ammonia: -1, nitrite: 0, nitrate: 0, days: 1 }),
    /cannot be negative/
  )
})
