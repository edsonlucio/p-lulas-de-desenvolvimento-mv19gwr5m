// pocketbase/migrations/0030_update_mkt_lideranca_links.js
//
// Atualiza os links de Marketing Digital e Liderança para os produtos próprios
// que o Edson criou na Kiwify (cada curso virou um produto com o nome correto,
// em vez de uma oferta dentro do produto "Vendas de Alto Impacto").
//
// Conferido no payload de cada checkout (08/11):
//   v2q5oGu → "Marketing Digital" ............... R$ 297,00 · onboarding completed
//   5gdrsT7 → "Liderança e Cultura de Ação" ..... R$ 247,00 · onboarding completed
//   g3DGpO1 → "Vendas de Alto Impacto" .......... R$ 197,00 · onboarding completed
//   jYoDQu6 → "Combo Tríade" .................... R$ 497,00 · onboarding completed
//
// Os quatro estão com empresa preenchida, e-mail de suporte real e nome na
// fatura próprio (não mais "TestedeCur").
//
// Idempotente: só grava quando o valor muda.
migrate(
  (app) => {
    const MAP = [
      { slug: 'marketing-digital', url: 'https://pay.kiwify.com.br/v2q5oGu' },
      { slug: 'lideranca-cultura-acao', url: 'https://pay.kiwify.com.br/5gdrsT7' },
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
        console.log('0030: curso ' + item.slug + ' não encontrado.')
        continue
      }
      const current = (course.getString('kiwify_checkout_url') || '').trim()
      if (current === item.url) {
        console.log('0030: ' + item.slug + ' já apontava para o link certo.')
        continue
      }
      course.set('kiwify_checkout_url', item.url)
      app.save(course)
      console.log(
        '0030: ' + item.slug + ' → ' + item.url + ' (antes: ' + (current || 'vazio') + ')',
      )
    }

    // Relatório final: o mapa completo de preço × link.
    try {
      const courses = app.findRecordsByFilter('courses', '', '+price', 100, 0)
      for (let i = 0; i < courses.length; i++) {
        const c = courses[i]
        console.log(
          '0030: ' +
            c.getString('title') +
            ' | R$ ' +
            c.getInt('price') +
            ' | ' +
            (c.getString('kiwify_checkout_url') || '(vazio)'),
        )
      }
      const combos = app.findRecordsByFilter('combos', '', '+price', 100, 0)
      for (let i = 0; i < combos.length; i++) {
        const c = combos[i]
        console.log(
          '0030: ' +
            c.getString('title') +
            ' | R$ ' +
            c.getInt('price') +
            ' | ' +
            (c.getString('kiwify_checkout_url') || '(vazio)'),
        )
      }
    } catch (e) {
      console.log('0030: falha no relatório: ' + e)
    }
  },
  (app) => {
    console.log('0030: reversão ignorada (links de cobrança preservados).')
  },
)
