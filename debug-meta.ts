import { TextLoader } from '@langchain/classic/document_loaders/fs/text'
import { RecursiveCharacterTextSplitter } from '@langchain/textsplitters'

const loader = new TextLoader('./docs/faq.md')
const docs = await loader.load()
const splitter = new RecursiveCharacterTextSplitter({ chunkSize: 500, chunkOverlap: 50 })
const chunks = await splitter.splitDocuments(docs)

console.log('=== RAW DOC metadata ===')
console.log(JSON.stringify(docs[0]?.metadata, null, 2))
console.log('=== CHUNK[0] metadata ===')
console.log(JSON.stringify(chunks[0]?.metadata, null, 2))
console.log('=== CHUNK[1] metadata ===')
console.log(JSON.stringify(chunks[1]?.metadata, null, 2))
