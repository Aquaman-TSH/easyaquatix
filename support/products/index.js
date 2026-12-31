// The products people can pick on the Support page.
//
// To add one: make support/products/<id>/ with product.js, rules.js and questions.js, import
// it here and in packs.js, then run "npm run support:refresh". List a product only once it
// has a real public manual, because the assistant answers from nothing else. Step-by-step help
// without AI is optional: guided.js, given as `guided` in product.js.
//
// This file and every product.js, guided.js and log.js are sent to the browser. Keep the guide and the rules out.

import { aquaticSentinel } from './aquatic-sentinel/product.js'

export const products = [aquaticSentinel]

export const getSupportProduct = (id) => products.find((product) => product.id === id) ?? null
