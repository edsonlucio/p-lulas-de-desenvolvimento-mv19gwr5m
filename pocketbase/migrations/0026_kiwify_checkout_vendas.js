// pocketbase/migrations/0026_kiwify_checkout_vendas.js
//
// Liga o checkout da Kiwify ao curso certo.
//
// O link https://pay.kiwify.com.br/g3DGpO1 foi conferido no próprio checkout:
// produto "Pílulas de Desenvolvimento", valor de R$ 197,00 (19700 centavos no
// payload da Kiwify). Na plataforma, o único item com esse preço é o curso
// "Vendas de Alto Impacto" (slug vendas-alto-impacto), que estava justamente
// sem link — os outros são Marketing Digital (R$ 297, já com link), Liderança
// (R$ 247) e o Combo Tríade (R$ 497).
//
// Idempotente: se o campo já tiver um link, não sobrescreve — se o dono trocar
// o checkout depois pelo painel, uma nova publicação não desfaz a troca dele.
migrate(
  (app) => {
    const LINK = 'https://pay.kiwify.com.br/g3DGpO1'
    const SLUG = 'vendas-alto-impacto'

    let course = null
    try {
      course = app.findFirstRecordByFilter('courses', 'slug = {:slug}', { slug: SLUG })
    } catch (e) {
      course = null
    }

    if (!course) {
      console.log('0026: curso ' + SLUG + ' não encontrado; nada a fazer.')
      return
    }

    const current = (course.getString('kiwify_checkout_url') || '').trim()
    if (current) {
      console.log('0026: curso já tinha checkout configurado (' + current + '); preservado.')
      return
    }

    course.set('kiwify_checkout_url', LINK)
    app.save(course)
    console.log(
      '0026: checkout ligado em ' +
        course.getString('title') +
        ' (R$ ' +
        course.getInt('price') +
        ')',
    )

    // Diagnóstico: deixa no log o mapa de preço × link de cada curso publicado.
    try {
      const all = app.findRecordsByFilter('courses', '', '+price', 100, 0)
      for (let i = 0; i < all.length; i++) {
        const c = all[i]
        console.log(
          '0026: ' +
            c.getString('slug') +
            ' | R$ ' +
            c.getInt('price') +
            ' | link = ' +
            (c.getString('kiwify_checkout_url') || '(vazio)'),
        )
      }
    } catch (e) {
      console.log('0026: falha ao listar cursos: ' + e)
    }
  },
  (app) => {
    // Reversão não apaga o link: perder a configuração de cobrança é pior.
    console.log('0026: reversão ignorada (link de checkout preservado).')
  },
)
