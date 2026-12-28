#!/usr/bin/env node
const readline = require('node:readline');
const fs = require('node:fs');
const engine = require('./engine.cjs');

const string = {type: 'string'};
const category = {type: 'string', enum: ['screen', 'album', 'novel']};
const object = (properties, required = []) => ({type: 'object', properties, required, additionalProperties: false});
const tools = [
  {name: 'reference_stats', description: 'Inspect real reference coverage and current generation capability.', inputSchema: object({})},
  {name: 'reference_asset_queue', description: 'List the automatic asset preparation queue. Records are classified as directly bindable, ready for poster sample extraction, or missing a source asset.', inputSchema: object({
    category, action: string, limit: {type: 'integer', minimum: 1, maximum: 200},
  })},
  {name: 'search_references', description: 'Find film/TV title, album title and novel cover references by work name, typeface or tag. Every result includes edition, evidence and asset availability.', inputSchema: object({
    query: string, category, limit: {type: 'integer', minimum: 1, maximum: 50}, sourced_only: {type: 'boolean'},
  })},
  {name: 'get_reference', description: 'Read the source scope and generation status of one reference.', inputSchema: object({id: string}, ['id'])},
  {name: 'recommend_title', description: 'Find sourced design references and fonts covering a requested title. Uses metadata ranking. Return the basis and generation prerequisites to the user.', inputSchema: object({
    title: string, brief: string, category, reference_id: string,
  }, ['title'])},
  {name: 'inspect_reference_image', description: 'Locate text in a supplied local cover or poster image. Returns candidate title bounding boxes. Highly stylized lettering may require manual selection. Recognition does not establish typeface identity.', inputSchema: object({
    file: string, title: string,
  }, ['file', 'title'])},
  {name: 'extract_reference_samples', description: 'Extract transparent character samples from a supplied poster using labeled top-left normalized boxes and ink/background colors. Review the returned sample PNGs before binding the edition.', inputSchema: object({
    file: string, foreground: string, background: string, boxes: {type: 'array', minItems: 1, maxItems: 12, items: object({
      char: string, x: {type:'number'}, y: {type:'number'}, width: {type:'number'}, height: {type:'number'}
    }, ['char', 'x', 'y', 'width', 'height'])},
  }, ['file', 'foreground', 'background', 'boxes'])},
  {name: 'register_reference_assets', description: 'Bind supplied local font or transparent single-character PNG samples to a specific work edition. Saves locally so future generation can select the work directly. Experimental samples require review.', inputSchema: object({
    reference_id: string, edition: string, local_font: string, base_font: string,
    samples: {type: 'object', minProperties: 1, maxProperties: 12, additionalProperties: string},
  }, ['reference_id', 'edition'])},
  {name: 'prepare_reference_asset', description: 'One-step poster workflow: extract labeled transparent glyph samples from a supplied local poster and bind them to a work edition for later new-title generation. Review the samples before publishing.', inputSchema: object({
    reference_id: string, edition: string, file: string, foreground: string, background: string, base_font: string,
    boxes: {type: 'array', minItems: 1, maxItems: 12, items: object({
      char: string, x: {type:'number'}, y: {type:'number'}, width: {type:'number'}, height: {type:'number'}
    }, ['char', 'x', 'y', 'width', 'height'])},
  }, ['reference_id', 'edition', 'file', 'foreground', 'background', 'boxes'])},
  {name: 'generate_title', description: 'Create a local transparent PNG using an installed font or experimental inference from single-character PNG samples. A reference id alone may require assets. Preserve status and quality fields when presenting results.', inputSchema: object({
    title: string, reference_id: string, local_font: string, base_font: string, color: string,
    samples: {type: 'object', minProperties: 1, maxProperties: 12, additionalProperties: string},
  }, ['title'])},
];
for (const tool of tools) {
  tool.annotations = {
    readOnlyHint: !['generate_title', 'register_reference_assets', 'prepare_reference_asset', 'extract_reference_samples'].includes(tool.name),
    destructiveHint: false,
    openWorldHint: false,
  };
}
function error(code, message) { return {error: {code, message}}; }
function dispatch(message) {
  if (!message || typeof message !== 'object' || Array.isArray(message) || message.jsonrpc !== '2.0' || typeof message.method !== 'string') {
    return {jsonrpc: '2.0', id: null, ...error(-32600, 'Invalid Request')};
  }
  if (!Object.hasOwn(message, 'id')) return null;
  const response = {jsonrpc: '2.0', id: message.id};
  const {method, params = {}} = message;
  if (!params || typeof params !== 'object' || Array.isArray(params)) return {...response, ...error(-32602, 'Invalid params')};
  if (method === 'initialize') return {...response, result: {
    protocolVersion: '2025-06-18', capabilities: {tools: {}},
    serverInfo: {name: 'global-font-index', version: '0.1.0'},
    instructions: 'Find real film/TV, album and novel title references. Inspect source scope and asset status. Ask generate_title for user-supplied local font or reference PNG inputs. Show experimental quality flags. Metadata-only references require assets before generation. Recommendation currently ranks tags and glyph coverage. Work-specific precise generation and image composition are under development.',
  }};
  if (method === 'ping') return {...response, result: {}};
  if (method === 'tools/list') return {...response, result: {tools}};
  if (method !== 'tools/call') return {...response, ...error(-32601, 'Method not found')};
  const tool = tools.find(tool => tool.name === params.name);
  if (!tool) return {...response, ...error(-32602, 'Unknown tool')};
  const args = params.arguments || {};
  if (!args || typeof args !== 'object' || Array.isArray(args)) return {...response, ...error(-32602, 'Invalid tool arguments')};
  if (Object.keys(args).some(key => !Object.hasOwn(tool.inputSchema.properties, key)) ||
      tool.inputSchema.required.some(key => !Object.hasOwn(args, key))) return {...response, ...error(-32602, 'Unexpected or missing tool arguments')};
  try {
    const handlers = {
      reference_stats: () => engine.stats(),
      reference_asset_queue: () => engine.assetQueue(args),
      search_references: () => engine.search(args),
      get_reference: () => engine.getReference(args.id),
      recommend_title: () => engine.recommend(args),
      generate_title: () => engine.generate(args),
      register_reference_assets: () => engine.registerAssets(args),
      prepare_reference_asset: () => engine.prepareReferenceAsset(args),
      extract_reference_samples: () => engine.extractSamples(args),
      inspect_reference_image: () => engine.inspectImage(args),
    };
    const result = handlers[params.name]();
    const content = [{type: 'text', text: JSON.stringify(result)}];
    if (params.name === 'generate_title' && result.output) {
      content.push({type: 'image', mimeType: 'image/png', data: fs.readFileSync(result.output).toString('base64')});
    }
    return {...response, result: {content, structuredContent: result}};
  } catch (failure) {
    return {...response, result: {isError: true, content: [{type: 'text', text: failure.message}]}};
  }
}
if (require.main === module) {
  const reader = readline.createInterface({input: process.stdin, crlfDelay: Infinity});
  reader.on('line', line => {
    let response;
    try { response = dispatch(JSON.parse(line)); }
    catch { response = {jsonrpc: '2.0', id: null, ...error(-32700, 'Parse error')}; }
    if (response) process.stdout.write(JSON.stringify(response) + '\n');
  });
}
module.exports = {dispatch};
