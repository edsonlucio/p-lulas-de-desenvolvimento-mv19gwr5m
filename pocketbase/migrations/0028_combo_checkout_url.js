// pocketbase/migrations/0028_combo_checkout_url.js
//
// Dá ao combo um campo próprio para o link de checkout da Kiwify.
//
// Antes, só o curso tinha esse campo. Quem vendesse combo pela Kiwify não tinha
// onde colar o link — e, mesmo colando, o webhook só matriculava em um curso
// (o campo `course` do pedido), deixando o comprador do combo sem acesso a nada.
//
// Idempotente: se o campo já existir, não mexe.
migrate(
  (app) => {
    const combos = app.findCollectionByNameOrId('combos')

    if (combos.fields.getByName('kiwify_checkout_url')) {
      console.log('0028: campo já existe em combos; nada a fazer.')
      return
    }

    combos.fields.add(
      new TextField({
        name: 'kiwify_checkout_url',
        required: false,
        max: 1000,
      }),
    )
    app.save(combos)
    console.log('0028: campo kiwify_checkout_url criado em combos.')
  },
  (app) => {
    // Manter o campo na reversão: apagar perderia o link já configurado.
    console.log('0028: reversão ignorada (campo preservado).')
  },
)
