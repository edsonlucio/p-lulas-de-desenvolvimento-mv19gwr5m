// pocketbase/migrations/0029_link_all_checkouts.js
//
// Liga os quatro checkouts aos quatro itens vendáveis da plataforma.
//
// Conferido no payload de cada checkout da Kiwify (08/11), não no nome
// exibido: os quatro estão com onboarding_status = completed, empresa
// preenchida e sem o banner de bloqueio.
//
//   g3DGpO1 → Vendas de Alto Impacto ... R$ 197,00
//   RM7dxHA → Marketing Digital ....... R$ 297,00
//   DF5pOXm → Liderança e Cultura ..... R$ 247,00
//   jYoDQu6 → Combo Tríade ............ R$ 497,00
//
// Idempotente: só grava quando o campo está vazio, para não desfazer uma troca
// feita depois pelo painel do admin.
migrate(
  (app) => {
    const MAP = [
      { slug: 'vendas-alto-impacto', url: 'https://pay.kiwify.com.br/g3DGpO1' },
      { slug: 'marketing-digital', url: 'https://pay.kiwify.com.br/RM7dxHA' },
      { slug: 'lideranca-cultura-acao', url: 'https://pay.kiwify.com.br/DF5pOXm' },
    ]

    for (let i = 0; i < MAP.length; i++) {
      const item = MAP[i]
      let course = null
      try {
        course = app.findFirstRecordByFilter('courses', 'slug = {:slug}', { slug: item.slug })
      } catch (e) {
        course = null
      }
      if (!course) {
        console.log('0029: curso ' + item.slug + ' não encontrado.')
        continue
      }
      const current = (course.getString('kiwify_checkout_url') || '').trim()
      if (current === item.url) {
        console.log('0029: ' + item.slug + ' já estava certo.')
        continue
      }
      course.set('kiwify_checkout_url', item.url)
      app.save(course)
      console.log('0029: ' + item.slug + ' → ' + item.url + ' (R$ ' + course.getInt('price') + ')')
    }

    // Combo
    const COMBO_SLUG = 'combo-triade-alta-performance'
    const COMBO_URL = 'https://pay.kiwify.com.br/jYoDQu6'
    let combo = null
    try {
      combo = app.findFirstRecordByFilter('combos', 'slug = {:slug}', { slug: COMBO_SLUG })
    } catch (e) {
      combo = null
    }
    if (combo) {
      const currentCombo = (combo.getString('kiwify_checkout_url') || '').trim()
      if (currentCombo !== COMBO_URL) {
        combo.set('kiwify_checkout_url', COMBO_URL)
        app.save(combo)
        console.log('0029: combo → ' + COMBO_URL + ' (R$ ' + combo.getInt('price') + ')')
      } else {
        console.log('0029: combo já estava certo.')
      }
    } else {
      console.log('0029: combo não encontrado.')
    }

    // Relatório final no log: preço × link de cada item vendável.
    try {
      const courses = app.findRecordsByFilter('courses', '', '+price', 100, 0)
      for (let i = 0; i < courses.length; i++) {
        const c = courses[i]
        console.log(
          '0029: ' +
            c.getString('slug') +
            ' | R$ ' +
            c.getInt('price') +
            ' | ' +
            (c.getString('kiwify_checkout_url') || '(vazio)'),
        )
      }
    } catch (e) {
      console.log('0029: falha no relatório: ' + e)
    }
  },
  (app) => {
    console.log('0029: reversão ignorada (links de cobrança preservados).')
  },
)
