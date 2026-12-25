import {defineField, defineType} from 'sanity'

const GORIVO = ['Benzin', 'Dizel', 'Hibrid', 'Benzin hibrid', 'Plug-in hibrid', 'Električni', 'Benzin + gas (TNG)', 'Metan (CNG)']
const MENJAC = ['Manuelni', 'Automatik', 'DSG', 'Poluautomatik']
const KAROSERIJA = ['Limuzina', 'Sedan', 'Hečbek', 'Karavan', 'SUV', 'Kupe', 'Kabriolet', 'Monovolumen', 'Pickup', 'Kombi']
const POGON = ['Prednji', 'Zadnji', '4x4']
const OZNAKA = ['Novo u ponudi', 'Mala kilometraža', 'Servisna knjiga', 'Garancija', 'Najbolja cena', 'Cena snižena', 'Premium', 'Električni']

export const vozilo = defineType({
  name: 'vozilo',
  title: 'Vozilo',
  type: 'document',
  groups: [
    {name: 'osnovno', title: 'Osnovno', default: true},
    {name: 'tehnicko', title: 'Tehnički podaci'},
    {name: 'opis', title: 'Opis i oprema'},
  ],
  fields: [
    defineField({name: 'marka', title: 'Marka', type: 'string', group: 'osnovno', description: 'npr. BMW, Audi, Škoda', validation: (r) => r.required()}),
    defineField({name: 'model', title: 'Model', type: 'string', group: 'osnovno', description: 'npr. 320d, A4, Octavia', validation: (r) => r.required()}),
    defineField({name: 'varijanta', title: 'Varijanta / paket', type: 'string', group: 'osnovno', description: 'npr. M Sport · 2.0 TDI (nije obavezno)'}),
    defineField({
      name: 'slug', title: 'Adresa stranice', type: 'slug', group: 'osnovno',
      description: 'Klikni „Generate“ – napravi se sama od marke, modela i godišta.',
      options: {source: (doc) => [doc.marka, doc.model, doc.godiste].filter(Boolean).join(' '), maxLength: 80},
      validation: (r) => r.required(),
    }),
    defineField({name: 'cena', title: 'Cena (€)', type: 'number', group: 'osnovno', validation: (r) => r.required().min(0)}),
    defineField({name: 'staraCena', title: 'Stara cena (€)', type: 'number', group: 'osnovno', description: 'Popuni samo ako je cena snižena – prikazaće se precrtana.'}),
    defineField({name: 'oznaka', title: 'Oznaka na kartici', type: 'string', group: 'osnovno', options: {list: OZNAKA}, initialValue: 'Novo u ponudi'}),
    defineField({
      name: 'slike', title: 'Fotografije', type: 'array', group: 'osnovno',
      description: 'Prva fotografija je glavna. Prevuci da promeniš redosled.',
      of: [{type: 'image', options: {hotspot: true}}],
      validation: (r) => r.required().min(1),
    }),
    defineField({name: 'prodato', title: 'Prodato', type: 'boolean', group: 'osnovno', description: 'Uključi kad se auto proda – nestaće iz ponude.', initialValue: false}),

    defineField({name: 'godiste', title: 'Godište', type: 'number', group: 'tehnicko', validation: (r) => r.required().min(1950).max(2030)}),
    defineField({name: 'kilometraza', title: 'Kilometraža (km)', type: 'number', group: 'tehnicko', validation: (r) => r.required().min(0)}),
    defineField({name: 'gorivo', title: 'Gorivo', type: 'string', group: 'tehnicko', options: {list: GORIVO}, validation: (r) => r.required()}),
    defineField({name: 'menjac', title: 'Menjač', type: 'string', group: 'tehnicko', options: {list: MENJAC, layout: 'radio', direction: 'horizontal'}, validation: (r) => r.required()}),
    defineField({name: 'karoserija', title: 'Karoserija', type: 'string', group: 'tehnicko', options: {list: KAROSERIJA}}),
    defineField({name: 'kubikaza', title: 'Kubikaža (cm³)', type: 'number', group: 'tehnicko', description: '0 za električna vozila'}),
    defineField({name: 'snaga', title: 'Snaga (KS)', type: 'number', group: 'tehnicko'}),
    defineField({name: 'pogon', title: 'Pogon', type: 'string', group: 'tehnicko', options: {list: POGON, layout: 'radio', direction: 'horizontal'}}),
    defineField({name: 'boja', title: 'Boja', type: 'string', group: 'tehnicko'}),
    defineField({name: 'vlasnika', title: 'Broj vlasnika', type: 'number', group: 'tehnicko'}),

    defineField({name: 'kratakOpis', title: 'Kratak opis (za karticu)', type: 'text', rows: 2, group: 'opis', validation: (r) => r.max(160)}),
    defineField({name: 'opis', title: 'Opis vozila', type: 'text', rows: 8, group: 'opis'}),
    defineField({name: 'oprema', title: 'Oprema', type: 'array', group: 'opis', of: [{type: 'string'}], options: {layout: 'tags'}, description: 'Upiši stavku i pritisni Enter (npr. Navigacija, Kamera za vožnju unazad).'}),
  ],
  orderings: [
    {title: 'Najnovije dodato', name: 'novo', by: [{field: '_createdAt', direction: 'desc'}]},
    {title: 'Cena – rastuće', name: 'cenaAsc', by: [{field: 'cena', direction: 'asc'}]},
  ],
  preview: {
    select: {marka: 'marka', model: 'model', godiste: 'godiste', cena: 'cena', media: 'slike.0', prodato: 'prodato'},
    prepare({marka, model, godiste, cena, media, prodato}) {
      return {
        title: [marka, model].filter(Boolean).join(' ') || 'Novo vozilo',
        subtitle: [godiste, cena != null ? cena.toLocaleString('sr-RS') + ' €' : null, prodato ? 'PRODATO' : null].filter(Boolean).join(' · '),
        media,
      }
    },
  },
})
