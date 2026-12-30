// Lets Node find three.js where the page finds it, in vendor/, so the tools need nothing installed.
import { registerHooks } from 'node:module'
registerHooks({ resolve: (name, from, next) => name === 'three' ? { url: new URL('vendor/three.module.js', import.meta.url).href, format: 'module', shortCircuit: true } : next(name, from) })
