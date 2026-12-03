const films = {
    orbit: { title: 'Орбита молчания', hall: 'Зал 1', price: 420 },
    rain: { title: 'Город после дождя', hall: 'Зал 2', price: 380 },
    sand: { title: 'Там, где садится солнце', hall: 'Зал 3', price: 350 },
};
const promoEnds = new Date('2026-12-10T23:00:00+03:00');
const money = amount => new Intl.NumberFormat('ru-RU', {style:'currency', currency:'RUB', maximumFractionDigits:0}).format(amount);
const getCart = () => JSON.parse(localStorage.getItem('kinokadr-cart') || '[]');
const saveCart = entries => localStorage.setItem('kinokadr-cart', JSON.stringify(entries));
const total = entries => entries.reduce((sum, entry) => sum + films[entry.film].price * entry.seats.length, 0);
const seatText = entry => entry.seats.map(seat => {
    const [row, place] = seat.split('-');
    return `ряд ${row}, место ${place}`;
}).join(' · ');

if (document.getElementById('countDown')) countdownTimer(promoEnds);

const installNote = document.querySelector('.kino-install');
if (installNote) {
    if (localStorage.getItem('kinokadr-install-hidden')) installNote.hidden = true;
    const installButton = installNote.querySelector('[data-install]');
    installNote.addEventListener('closed.bs.alert', () => localStorage.setItem('kinokadr-install-hidden', 'yes'));
    window.addEventListener('beforeinstallprompt', event => {
        event.preventDefault();
        installButton.hidden = false;
        installButton.onclick = async () => {
            installButton.hidden = true;
            await event.prompt();
        };
    });
    window.addEventListener('appinstalled', () => {
        installNote.hidden = true;
        localStorage.setItem('kinokadr-install-hidden', 'yes');
    });
}

const filters = document.querySelectorAll('[data-filter]');
filters.forEach(filter => filter.addEventListener('click', () => {
    filters.forEach(item => item.setAttribute('aria-pressed', String(item === filter)));
    document.querySelectorAll('[data-genre]').forEach(card => {
        card.hidden = filter.dataset.filter !== 'all' && card.dataset.genre !== filter.dataset.filter;
    });
}));

const reservation = document.querySelector('[data-reserve]');
reservation?.addEventListener('submit', event => {
    event.preventDefault();
    const data = new FormData(reservation);
    const film = reservation.dataset.film;
    const time = data.get('time');
    const seats = data.getAll('seat');
    if (!seats.length) {
        reservation.querySelector('[data-reserve-status]').textContent = 'Выберите хотя бы одно место.';
        return;
    }
    const entries = getCart();
    const previous = entries.find(entry => entry.film === film && entry.time === time);
    if (previous) previous.seats = [...new Set([...previous.seats, ...seats])];
    else entries.push({film, time, seats});
    saveCart(entries);
    location.href = 'cart.html';
});

const cart = document.querySelector('[data-cart]');
function renderCart() {
    const entries = getCart();
    const list = cart.querySelector('[data-cart-list]');
    list.replaceChildren();
    entries.forEach((entry,index) => {
        const row = document.createElement('article');
        row.className = 'cart-line';
        const title = document.createElement('h2');
        title.textContent = films[entry.film].title;
        const detail = document.createElement('p');
        detail.textContent = `${films[entry.film].hall} · ${entry.time} · ${seatText(entry)}`;
        const amount = document.createElement('strong');
        amount.textContent = money(films[entry.film].price * entry.seats.length);
        const remove = document.createElement('button');
        remove.className = 'cart-line__remove';
        remove.type = 'button';
        remove.textContent = 'Удалить';
        remove.addEventListener('click', () => {
            entries.splice(index, 1);
            saveCart(entries);
            renderCart();
        });
        row.append(title, detail, amount, remove);
        list.append(row);
    });
    cart.querySelector('[data-cart-total]').textContent = entries.length ? `Итого ${money(total(entries))}` : 'В корзине пока нет билетов.';
    cart.querySelector('[href="checkout.html"]').hidden = !entries.length;
}
if (cart) renderCart();

const checkout = document.querySelector('[data-checkout]');
if (checkout) {
    const entries = getCart();
    const summary = document.querySelector('[data-checkout-summary]');
    summary.textContent = entries.length ? `Билетов: ${entries.reduce((sum,entry) => sum + entry.seats.length,0)} · Итого ${money(total(entries))}` : 'Корзина пуста. Выберите билеты в афише.';
    checkout.hidden = !entries.length;
    checkout.addEventListener('submit', event => {
        event.preventDefault();
        const currentEntries = getCart();
        if (!currentEntries.length) { location.href = 'cart.html'; return; }
        const code = new FormData(checkout).get('promo').trim().toUpperCase();
        const eligible = currentEntries.filter(entry => entry.time < '13:00');
        if (code && (code !== 'КАДР10' || !eligible.length || Date.now() > promoEnds.getTime())) {
            checkout.querySelector('[data-checkout-status]').textContent = 'Промокод недействителен для выбранных сеансов.';
            return;
        }
        const amount = total(currentEntries) - (code ? Math.round(total(eligible) * .10) : 0);
        const number = 'КК-' + Date.now().toString(36).slice(-6).toUpperCase();
        sessionStorage.setItem('kinokadr-receipt', JSON.stringify({number, amount}));
        saveCart([]);
        location.href = 'receipt.html';
    });
}
const receipt = document.querySelector('[data-receipt]');
if (receipt) {
    const order = JSON.parse(sessionStorage.getItem('kinokadr-receipt') || 'null');
    receipt.textContent = order ? `№ ${order.number} · Сумма заказа ${money(order.amount)}` : 'Здесь появится номер оформленного заказа.';
}

const feedback = document.querySelector('[data-feedback]');
feedback?.addEventListener('submit', event => {
    event.preventDefault();
    feedback.reset();
    feedback.querySelector('[data-feedback-status]').textContent = 'Форма заполнена. Это демонстрация, сообщение не отправлено.';
});
