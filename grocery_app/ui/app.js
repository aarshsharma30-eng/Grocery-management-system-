const BASE_URL = "http://127.0.0.1:5000";

let cart = [];
let products = [];
let chartInstance = null;


async function loadProducts() {
    try {
        const res = await fetch(`${BASE_URL}/getProducts`);
        products = await res.json();

        const table = document.getElementById("productTable");
        const select = document.getElementById("productSelect");

        if (!table || !select) return;

        table.innerHTML = products.map(p => `
            <tr>
                <td class="fw-bold text-dark ps-4">${p.name}</td>
                <td>₹${parseFloat(p.price_per_unit).toFixed(2)}</td>
                <td class="text-muted">${p.uom_name}</td>
                <td class="text-end pe-4">
                    <button class="btn btn-sm text-danger border-0" onclick="deleteProduct(${p.product_id})">Delete</button>
                </td>
            </tr>
        `).join('');

        select.innerHTML = '<option value="" disabled selected>Choose a product...</option>' +
            products.map(p => `<option value="${p.product_id}">${p.name} (₹${p.price_per_unit})</option>`).join('');
    } catch (e) {
        console.error("Error loading products:", e);
    }
}

async function loadUOMs() {
    try {
        const res = await fetch(`${BASE_URL}/getUOMs`);
        const uoms = await res.json();
        const select = document.getElementById("uom");
        if (!select) return;
        select.innerHTML = uoms.map(u =>
            `<option value="${u.uom_id}">${u.uom_name}</option>`
        ).join('');
    } catch (e) {
        console.error("Error loading UOMs:", e);
    }
}

async function loadOrders() {
    try {
        const res = await fetch(`${BASE_URL}/getAllOrders`);
        const data = await res.json();
        const container = document.getElementById("ordersContainer");
        if (!container) return;

        container.innerHTML = "";
        data.reverse().forEach(order => {
            const itemsHtml = order.order_details.map(item => `
                <div class="d-flex justify-content-between align-items-center border-bottom py-2">
                    <span>
                        <strong class="text-dark">${item.product_name}</strong>
                        <span class="text-muted ms-1 small">x${item.quantity}</span>
                    </span>
                    <span class="fw-bold text-primary">₹${parseFloat(item.total_price).toFixed(2)}</span>
                </div>
            `).join('');

            container.innerHTML += `
                <div class="card p-4 mb-4 border-0 shadow-sm fade-in">
                    <div class="d-flex justify-content-between align-items-start mb-3">
                        <div>
                            <h5 class="fw-bold mb-0">Order #${order.order_id}</h5>
                            <small class="text-muted">${new Date(order.datetime).toLocaleString()}</small>
                        </div>
                        <span class="badge bg-dark px-3 py-2 rounded-pill">Total: ₹${order.total}</span>
                    </div>
                    <div class="mb-3">
                        <label class="text-uppercase fw-bold text-muted d-block small">Customer</label>
                        <span class="fw-semibold">${order.customer_name}</span>
                    </div>
                    <div class="bg-light p-3 rounded-3 border">
                        <label class="text-uppercase fw-bold text-muted d-block mb-2 small">Items Purchased</label>
                        ${itemsHtml}
                    </div>
                </div>`;
        });
    } catch (e) {
        console.error("Error loading orders:", e);
    }
}

async function loadAnalytics() {
    try {
        const res = await fetch(`${BASE_URL}/getAllOrders`);
        const data = await res.json();

        let totalRev = 0;
        const labels = [];
        const values = [];

        data.forEach(o => {
            totalRev += parseFloat(o.total);
            labels.push(new Date(o.datetime).toLocaleDateString());
            values.push(o.total);
        });

        document.getElementById("dashRevenue").innerText = totalRev.toLocaleString();
        document.getElementById("dashOrders").innerText = data.length;

        const ctx = document.getElementById("salesChart");
        if (!ctx) return;

        if (chartInstance) chartInstance.destroy();
        chartInstance = new Chart(ctx, {
            type: 'line',
            data: {
                labels: labels,
                datasets: [{
                    label: 'Revenue',
                    data: values,
                    borderColor: '#4f46e5',
                    tension: 0.4,
                    fill: true,
                    backgroundColor: 'rgba(79, 70, 229, 0.05)'
                }]
            },
            options: { plugins: { legend: { display: false } }, scales: { y: { beginAtZero: true } } }
        });
    } catch (e) {
        console.error("Error loading analytics:", e);
    }
}


function showSection(id) {
    const sections = ['dashboard', 'newOrder', 'products', 'orders'];
    sections.forEach(s => {
        const sec = document.getElementById(`${s}Section`);
        if (sec) sec.style.display = 'none';
        const nav = document.getElementById(`nav-${s}`);
        if (nav) nav.classList.remove('active');
    });

    const target = document.getElementById(`${id}Section`);
    if (target) target.style.display = 'block';

    const activeNav = document.getElementById(`nav-${id}`);
    if (activeNav) activeNav.classList.add('active');

    if (id === 'dashboard') loadAnalytics();
    else if (id === 'newOrder' || id === 'products') loadProducts();
    else if (id === 'orders') loadOrders();
}


function addToCart() {
    const pId = document.getElementById("productSelect").value;
    const qty = parseFloat(document.getElementById("quantity").value);

    if (!pId || isNaN(qty) || qty <= 0) {
        showStatusMessage("Enter valid product and quantity", "danger");
        return;
    }

    const p = products.find(x => x.product_id == pId);
    cart.push({
        product_id: pId,
        name: p.name,
        quantity: qty,
        price_per_unit: p.price_per_unit,
        total_price: qty * p.price_per_unit
    });

    document.getElementById("quantity").value = "";
    renderCart();
}

function renderCart() {
    const container = document.getElementById("cartList");
    let total = 0;

    if (cart.length === 0) {
        container.innerHTML = '<p class="text-muted small p-3">Cart is empty.</p>';
    } else {
        container.innerHTML = cart.map((item, i) => {
            total += item.total_price;
            return `
                <div class="d-flex justify-content-between align-items-center mb-2 p-3 bg-white rounded shadow-sm border">
                    <div>
                        <strong class="d-block">${item.name}</strong>
                        <small class="text-muted">${item.quantity} x ₹${item.price_per_unit}</small>
                    </div>
                    <div class="text-end">
                        <div class="fw-bold text-dark">₹${item.total_price.toFixed(2)}</div>
                        <button class="btn btn-sm p-0 text-danger" onclick="removeFromCart(${i})">Remove</button>
                    </div>
                </div>`;
        }).join('');
    }
    document.getElementById("total").innerText = total.toFixed(2);
}

function removeFromCart(i) {
    cart.splice(i, 1);
    renderCart();
}

async function placeOrder() {
    const name = document.getElementById("customerName").value;
    if (!name || cart.length === 0) {
        showStatusMessage("Please add items and customer name", "danger");
        return;
    }

    const orderData = {
        customer_name: name,
        grand_total: cart.reduce((a, b) => a + b.total_price, 0),
        order_details: cart
    };

    const formData = new FormData();
    formData.append("data", JSON.stringify(orderData));

    try {
        const response = await fetch(`${BASE_URL}/insertOrder`, { method: "POST", body: formData });
        if (response.ok) {
            showStatusMessage("Order placed successfully!", "success");
            cart = [];
            document.getElementById("customerName").value = "";
            renderCart();
            showSection('newOrder');
        } else {
            const err = await response.json();
            showStatusMessage(err.error || "Error saving order", "danger");
        }
    } catch (e) {
        showStatusMessage("Network error: Server not responding", "danger");
    }
}


async function addProduct() {
    const name = document.getElementById("productName").value;
    const uom = document.getElementById("uom").value;
    const price = document.getElementById("price").value;

    if (!name || !uom || !price) {
        showStatusMessage("Please fill all fields", "danger");
        return;
    }

    const formData = new FormData();
    formData.append("name", name);
    formData.append("uom_id", uom);
    formData.append("price_per_unit", price);

    try {
        const res = await fetch(`${BASE_URL}/insertProduct`, { method: "POST", body: formData });
        if (res.ok) {
            showStatusMessage("Product added!", "success");
            document.getElementById("productName").value = "";
            document.getElementById("price").value = "";
            loadProducts();
            const modalEl = document.getElementById('addProdModal');
            const modal = bootstrap.Modal.getInstance(modalEl);
            if (modal) modal.hide();
        } else {
            const err = await res.json();
            showStatusMessage(err.error || "Failed to add product", "danger");
        }
    } catch (e) {
        showStatusMessage("Error adding product", "danger");
    }
}

async function deleteProduct(productId) {
    if (!confirm("Are you sure you want to delete this product?")) return;

    const formData = new FormData();
    formData.append("product_id", productId);

    try {
        const res = await fetch(`${BASE_URL}/deleteProduct`, { method: "POST", body: formData });
        if (res.ok) {
            showStatusMessage("Product deleted", "success");
            loadProducts();
        } else {
            const err = await res.json();
            showStatusMessage(err.error || "Error deleting product", "danger");
        }
    } catch (e) {
        showStatusMessage("Error deleting product", "danger");
    }
}



function showStatusMessage(text, type) {
    const msg = document.createElement("div");
    msg.className = `status-toast ${type}`;
    msg.innerText = text;
    document.body.appendChild(msg);
    setTimeout(() => {
        msg.classList.add("fade-out");
        setTimeout(() => msg.remove(), 500);
    }, 3000);
}

window.onload = () => {
    loadUOMs();         
    showSection('dashboard');
};