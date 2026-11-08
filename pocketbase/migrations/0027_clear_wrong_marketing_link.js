// pocketbase/migrations/0027_clear_wrong_marketing_link.js
//
// Remove um link de checkout que está vendendo o curso errado pelo preço errado.
//
// O curso "Marketing Digital" (R$ 297) estava apontando para
// https://pay.kiwify.com.br/jYoDQu6, mas esse link não é do Marketing Digital:
// abrindo o checkout, o produto se chama "Teste de Curso" e custa R$ 5,00
// (500 centavos no payload da Kiwify). Ou seja: qualquer pessoa que clicasse em
// "Quero me matricular" no Marketing Digital compraria acesso por R$ 5.
//
// Enquanto não houver o checkout certo, o botão volta ao checkout demonstrativo
// da própria plataforma — que é melhor do que cobrar o preço errado.
//
// Idempotente: só age se o link ainda for exatamente esse.
migrate(
  (app) => {
    const WRONG = 'https://pay.kiwify.com.br/jYoDQu6'
    const SLUG = 'marketing-digital'

    let course = null
    try {
      course = app.findFirstRecordByFilter('courses', 'slug = {:slug}', { slug: SLUG })
    } catch (e) {
      course = null
    }

    if (!course) {
      console.log('0027: curso ' + SLUG + ' não encontrado; nada a fazer.')
      return
    }

    const current = (course.getString('kiwify_checkout_url') || '').trim()
    if (current !== WRONG) {
      console.log('0027: link atual é outro (' + (current || 'vazio') + '); preservado.')
      return
    }

    course.set('kiwify_checkout_url', '')
    app.save(course)
    console.log(
      '0027: link de teste (R$ 5,00) removido do curso ' +
        course.getString('title') +
        ' (R$ ' +
        course.getInt('price') +
        '). Aguardando o checkout correto.',
    )
  },
  (app) => {
    // Não devolve o link errado: reverter reintroduziria a cobrança a R$ 5.
    console.log('0027: reversão ignorada (link incorreto não é restaurado).')
  },
)
