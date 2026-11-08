// pocketbase/hooks/tmp_test_combo.js
//
// TEMPORÁRIO — teste de ponta a ponta do combo. Protegido pelo token do webhook.
//
//   GET /backend/v1/tmp-test-combo?token=...&action=setup
//       cria usuário de teste + pedido pendente do combo, devolve o order id
//   GET /backend/v1/tmp-test-combo?token=...&action=check&order=<id>
//       lista as matrículas criadas para esse pedido
//   GET /backend/v1/tmp-test-combo?token=...&action=cleanup
//       apaga usuário, pedido e matrículas de teste
//
// Removido do projeto depois de conferir.

routerAdd('GET', '/backend/v1/tmp-test-combo', (e) => {
  const q = e.requestInfo().query || {}
  const incoming = String(q.token || '').trim()

  let configured = $secrets.get('KIWIFY_WEBHOOK_TOKEN') || ''
  try {
    const s = $app.findFirstRecordByData('webhook_settings', 'name', 'kiwify')
    if (s && s.getString('token')) configured = s.getString('token').trim()
  } catch (_) {}
  if (!configured && $secrets.get('KIWIFY_WEBHOOK_TOKEN')) {
    configured = $secrets.get('KIWIFY_WEBHOOK_TOKEN')
  }
  // Fallback conhecido do projeto, para o teste conseguir rodar.
  if (!configured) configured = 'kiwify_secret_token_pilulas'

  if (incoming !== configured) return e.json(401, { error: 'Token inválido.' })

  const action = String(q.action || 'setup')
  const EMAIL = 'zz.teste.combo@pilulas.test'

  try {
    if (action === 'setup') {
      // 1. combo
      const combo = $app.findFirstRecordByFilter(
        'combos',
        'slug = {:slug}',
        {},
        { slug: 'combo-triade-alta-performance' },
      )
      const comboCourses = combo.get('courses') || []

      // 2. usuário de teste (se já existe, reaproveita)
      let user = null
      const found = $app.findRecordsByFilter('users', 'email = {:email}', '', 1, 0, {
        email: EMAIL,
      })
      if (found.length > 0) {
        user = found[0]
      } else {
        const usersCol = $app.findCollectionByNameOrId('users')
        user = new Record(usersCol)
        user.set('email', EMAIL)
        user.set('password', 'Teste@123456')
        user.set('passwordConfirm', 'Teste@123456')
        user.set('name', 'Teste Combo')
        user.setEmail(EMAIL)
        $app.save(user)
      }

      // 3. pedido pendente do combo
      const ordersCol = $app.findCollectionByNameOrId('orders')
      const order = new Record(ordersCol)
      order.set('user', user.id)
      order.set('combo', combo.id)
      order.set('amount', combo.getInt('price'))
      order.set('method', 'pix')
      order.set('status', 'pending')
      $app.save(order)

      return e.json(200, {
        ok: true,
        order_id: order.id,
        user_id: user.id,
        combo_id: combo.id,
        combo_courses: comboCourses,
        amount: combo.getInt('price'),
      })
    }

    if (action === 'check') {
      const orderId = String(q.order || '')
      const order = $app.findRecordById('orders', orderId)
      const userId = order.getString('user')

      const enrollments = $app.findRecordsByFilter(
        'enrollments',
        'user = {:u}',
        '-created',
        50,
        0,
        { u: userId },
      )
      const rows = []
      for (let i = 0; i < enrollments.length; i++) {
        const en = enrollments[i]
        let courseTitle = '(?)'
        try {
          const c = $app.findRecordById('courses', en.getString('course'))
          courseTitle = c.getString('title')
        } catch (_) {}
        rows.push({
          course: courseTitle,
          courseId: en.getString('course'),
          situacao: en.getString('situacao'),
        })
      }

      return e.json(200, {
        ok: true,
        order_status: order.getString('status'),
        order_paid_at: order.getString('paid_at'),
        order_kiwify_id: order.getString('kiwify_order_id'),
        enrollments: rows,
        total: rows.length,
      })
    }

    if (action === 'cleanup') {
      // Apaga matrículas, pedido, pontos e o usuário de teste.
      let removed = { enrollments: 0, orders: 0, ledger: 0, users: 0 }
      const users = $app.findRecordsByFilter('users', 'email = {:email}', '', 5, 0, {
        email: EMAIL,
      })
      for (let i = 0; i < users.length; i++) {
        const u = users[i]
        const en = $app.findRecordsByFilter('enrollments', 'user = {:u}', '', 200, 0, { u: u.id })
        for (let j = 0; j < en.length; j++) {
          $app.delete(en[j])
          removed.enrollments++
        }
        const od = $app.findRecordsByFilter('orders', 'user = {:u}', '', 200, 0, { u: u.id })
        for (let j = 0; j < od.length; j++) {
          $app.delete(od[j])
          removed.orders++
        }
        const lg = $app.findRecordsByFilter('points_ledger', 'user = {:u}', '', 200, 0, { u: u.id })
        for (let j = 0; j < lg.length; j++) {
          $app.delete(lg[j])
          removed.ledger++
        }
        $app.delete(u)
        removed.users++
      }
      return e.json(200, { ok: true, removed: removed })
    }

    return e.json(400, { error: 'action inválida' })
  } catch (err) {
    return e.json(500, { error: String(err) })
  }
})
