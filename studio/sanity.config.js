import {defineConfig} from 'sanity'
import {structureTool} from 'sanity/structure'
import {vozilo} from './schemaTypes/vozilo'

const projectId = process.env.SANITY_STUDIO_PROJECT_ID || 'nepodeseno'
const dataset = process.env.SANITY_STUDIO_DATASET || 'production'

export default defineConfig({
  name: 'autoline',
  title: 'AutoLine – administracija',
  projectId,
  dataset,
  plugins: [
    structureTool({
      structure: (S) =>
        S.list()
          .title('AutoLine')
          .items([
            S.listItem()
              .title('Vozila u ponudi')
              .child(S.documentList().title('Vozila u ponudi').schemaType('vozilo').filter('_type == "vozilo" && prodato != true').initialValueTemplates([S.initialValueTemplateItem('vozilo')]).defaultOrdering([{field: '_createdAt', direction: 'desc'}])),
            S.listItem()
              .title('Prodata vozila')
              .child(S.documentList().title('Prodata vozila').schemaType('vozilo').filter('_type == "vozilo" && prodato == true')),
            S.divider(),
            S.documentTypeListItem('vozilo').title('Sva vozila'),
          ]),
    }),
  ],
  schema: {types: [vozilo]},
})
