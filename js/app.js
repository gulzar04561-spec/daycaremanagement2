
let db = getDB(),
    currentUser = null,
    currentPage = "dashboard",
    editingChild = null,
    editingStaff = null;

const $ = id => document.getElementById(id);

const authView = $("authView"),
    registerView = $("registerView"),
    appView = $("appView");

function toast(msg) {
    $("toast").textContent = msg;
    $("toast").classList.add("show");
    setTimeout(() => $("toast").classList.remove("show"), 2300);
}

function showAuth() {
    authView.classList.remove("hidden");
    registerView.classList.add("hidden");
    appView.classList.add("hidden");
    $("headerUser").classList.add("hidden");
}

function login(email, password) {
    db = getDB();
    return db.users.find(
        u => u.email.toLowerCase() === email.toLowerCase() && u.password === password
    );
}

$("loginForm").addEventListener("submit", e => {
    e.preventDefault();

    let u = login(
        $("loginEmail").value.trim(),
        $("loginPassword").value
    );

    if (!u) {
        $("authMessage").textContent = "Incorrect email or password.";
        return;
    }

    currentUser = u;
    openApp();
});

$("showRegister").onclick = e => {
    e.preventDefault();
    authView.classList.add("hidden");
    registerView.classList.remove("hidden");
};

$("showLogin").onclick = e => {
    e.preventDefault();
    showAuth();
};

$("registerForm").addEventListener("submit", e => {
    e.preventDefault();

    db = getDB();

    let email = $("regEmail").value.trim().toLowerCase();

    if (db.users.some(u => u.email.toLowerCase() === email)) {
        $("registerMessage").textContent = "An account with this email already exists.";
        return;
    }

    let u = {
        id: nextId(db.users),
        name: $("regName").value.trim(),
        email,
        password: $("regPassword").value,
        role: "parent"
    };

    db.users.push(u);
    saveDB(db);
    currentUser = u;
    openApp();
    toast("Account created successfully");
});

$("logoutBtn").onclick = () => {
    currentUser = null;
    showAuth();
    $("loginPassword").value = "";
    toast("You have logged out");
};

function openApp() {
    authView.classList.add("hidden");
    registerView.classList.add("hidden");
    appView.classList.remove("hidden");

    $("headerUser").textContent = currentUser.name;
    $("headerUser").classList.remove("hidden");

    $("sideName").textContent = currentUser.name;
    $("sideRole").textContent = roleName(currentUser.role);
    $("sideAvatar").textContent = currentUser.name.charAt(0).toUpperCase();

    buildNav();
    renderPage("dashboard");
}

function roleName(r) {
    return r === "admin" ? "Administrator" :
        r === "staff" ? "Staff member" : "Parent";
}

function buildNav() {
    let items = currentUser.role === "admin" ?
        [
            ["dashboard", "▦", "Dashboard"],
            ["children", "♧", "Children"],
            ["staff", "♙", "Staff"],
            ["bookings", "▣", "Bookings"],
            ["reports", "▤", "Reports"]
        ] :
        currentUser.role === "parent" ?
            [
                ["dashboard", "▦", "Dashboard"],
                ["mychildren", "♧", "My children"],
                ["bookings", "▣", "Bookings"]
            ] :
            [
                ["dashboard", "▦", "Dashboard"],
                ["attendance", "✓", "Attendance"],
                ["children", "♧", "Children"]
            ];

    $("navLinks").innerHTML = items.map(i =>
        `<div class="nav-link ${currentPage === i[0] ? "active" : ""}" data-page="${i[0]}">${i[1]} &nbsp; ${i[2]}</div>`
    ).join("");

    document.querySelectorAll(".nav-link").forEach(n =>
        n.onclick = () => renderPage(n.dataset.page)
    );
}

function renderPage(page) {
    currentPage = page;
    buildNav();

    let titles = {
        dashboard: "Dashboard",
        children: "Children",
        staff: "Staff management",
        bookings: "Bookings",
        reports: "Reports",
        mychildren: "My children",
        attendance: "Attendance"
    };

    $("pageTitle").textContent = titles[page] || "Dashboard";
    $("pageEyebrow").textContent = roleName(currentUser.role).toUpperCase();

    $("pageSubtitle").textContent = page === "dashboard" ?
        "Here is what's happening at Little Steps." :
        "Manage and review daycare information.";

    let html = "";

    if (page === "dashboard") html = dashboardHTML();
    if (page === "children") html = childrenHTML();
    if (page === "mychildren") html = myChildrenHTML();
    if (page === "staff") html = staffHTML();
    if (page === "bookings") html = bookingsHTML();
    if (page === "attendance") html = attendanceHTML();
    if (page === "reports") html = reportsHTML();

    $("pageContent").innerHTML = html;
    attachPageEvents();
}

function dashboardHTML() {
    let mine = db.children.filter(c => c.parentEmail === currentUser.email);

    let bookings = currentUser.role === "parent" ?
        db.bookings.filter(b => b.parent === currentUser.name) :
        db.bookings;

    let children = currentUser.role === "parent" ? mine : db.children;
    let staff = currentUser.role === "staff" ? [] : db.staff;

    let pending =
        db.bookings.filter(b => b.status === "Pending").length +
        db.children.filter(c => c.status === "Pending").length;

    let stats = currentUser.role === "parent" ?
        [
            ["My children", mine.length],
            ["My bookings", bookings.length],
            ["Approved", bookings.filter(b => b.status === "Approved").length],
            ["Pending", bookings.filter(b => b.status === "Pending").length]
        ] :
        currentUser.role === "staff" ?
            [
                ["Children", db.children.length],
                ["Today's attendance", db.attendance.filter(a => a.date === today()).length],
                ["Bookings", db.bookings.length],
                ["Pending items", pending]
            ] :
            [
                ["Children", db.children.length],
                ["Staff members", db.staff.length],
                ["Bookings", db.bookings.length],
                ["Pending requests", pending]
            ];

    return `
        <div class="stats">
            ${stats.map(s => `
                <div class="stat">
                    <span>${s[0]}</span>
                    <strong>${s[1]}</strong>
                    <em>Current records</em>
                </div>
            `).join("")}
        </div>

        <div class="panel">
            <div class="panel-head">
                <h3>${currentUser.role === "parent" ? "My recent bookings" : "Recent bookings"}</h3>
                <button class="mini" data-go="bookings">View all</button>
            </div>
            ${bookingTable(bookings.slice(-5).reverse(), currentUser.role === "admin")}
        </div>

        <div class="panel">
            <div class="panel-head">
                <h3>${currentUser.role === "parent" ? "My children" : "Children overview"}</h3>
                <button class="mini" data-go="${currentUser.role === "parent" ? "mychildren" : "children"}">View all</button>
            </div>
            ${childTable(children.slice(0, 5), false)}
        </div>
    `;
}

function childTable(list, actions) {
    if (!list.length) return `<div class="empty">No child records found.</div>`;

    return `
        <div class="table-wrap">
            <table>
                <thead>
                    <tr>
                        <th>Child name</th>
                        <th>Age</th>
                        <th>Parent</th>
                        <th>Status</th>
                        ${actions ? '<th>Actions</th>' : ""}
                    </tr>
                </thead>

                <tbody>
                    ${list.map(c => `
                        <tr>
                            <td><b>${esc(c.name)}</b></td>
                            <td>${esc(c.age)}</td>
                            <td>${esc(c.parent)}</td>
                            <td>${statusTag(c.status)}</td>

                            ${actions ? `
                                <td>
                                    <div class="actions">
                                        <button class="mini" data-edit-child="${c.id}">Edit</button>
                                        <button class="mini danger" data-delete-child="${c.id}">Delete</button>
                                    </div>
                                </td>
                            ` : ""}
                        </tr>
                    `).join("")}
                </tbody>
            </table>
        </div>
    `;
}

function childrenHTML() {
    return `
        <div class="panel">
            <div class="panel-head">
                <h3>Child records</h3>
                <button class="btn primary" id="addChildBtn">+ Add child</button>
            </div>

            <div class="toolbar">
                <input id="childSearch" placeholder="Search children or parents...">

                <select id="childStatus">
                    <option value="">All statuses</option>
                    <option>Pending</option>
                    <option>Approved</option>
                    <option>Rejected</option>
                </select>
            </div>

            <div id="childrenTable">${childTable(db.children, true)}</div>
        </div>

        <div id="childFormPanel"></div>
    `;
}

function myChildrenHTML() {
    let mine = db.children.filter(c => c.parentEmail === currentUser.email);

    return `
        <div class="panel">
            <div class="panel-head">
                <h3>Registered children</h3>
                <button class="btn primary" id="addChildBtn">+ Register child</button>
            </div>

            ${childTable(mine, false)}
        </div>

        <div id="childFormPanel"></div>
    `;
}

function staffHTML() {
    return `
        <div class="panel">
            <div class="panel-head">
                <h3>Staff members</h3>
                <button class="btn primary" id="addStaffBtn">+ Add staff</button>
            </div>

            <div class="toolbar">
                <input id="staffSearch" placeholder="Search staff...">
            </div>

            <div id="staffTable">${staffTable(db.staff)}</div>
        </div>

        <div id="staffFormPanel"></div>
    `;
}

function staffTable(list) {
    if (!list.length) return `<div class="empty">No staff records found.</div>`;

    return `
        <div class="table-wrap">
            <table>
                <thead>
                    <tr>
                        <th>Name</th>
                        <th>Position</th>
                        <th>Email</th>
                        <th>Actions</th>
                    </tr>
                </thead>

                <tbody>
                    ${list.map(s => `
                        <tr>
                            <td><b>${esc(s.name)}</b></td>
                            <td>${esc(s.role)}</td>
                            <td>${esc(s.email)}</td>

                            <td>
                                <div class="actions">
                                    <button class="mini" data-edit-staff="${s.id}">Edit</button>
                                    <button class="mini danger" data-delete-staff="${s.id}">Delete</button>
                                </div>
                            </td>
                        </tr>
                    `).join("")}
                </tbody>
            </table>
        </div>
    `;
}

function bookingsHTML() {
    let list = currentUser.role === "parent" ?
        db.bookings.filter(b => b.parent === currentUser.name) :
        db.bookings;

    return `
        <div class="panel">
            <div class="panel-head">
                <h3>${currentUser.role === "parent" ? "My booking requests" : "Booking requests"}</h3>

                ${currentUser.role === "parent" ?
                    '<button class="btn primary" id="addBookingBtn">+ New booking</button>' :
                    ""}
            </div>

            <div class="toolbar">
                <input id="bookingSearch" placeholder="Search child or parent...">

                <select id="bookingStatus">
                    <option value="">All statuses</option>
                    <option>Pending</option>
                    <option>Approved</option>
                    <option>Rejected</option>
                </select>
            </div>

            <div id="bookingTable">${bookingTable(list, currentUser.role === "admin")}</div>
        </div>

        <div id="bookingFormPanel"></div>
    `;
}

function bookingTable(list, admin) {
    if (!list.length) return `<div class="empty">No bookings found.</div>`;

    return `
        <div class="table-wrap">
            <table>
                <thead>
                    <tr>
                        <th>Child</th>
                        <th>Parent</th>
                        <th>Date</th>
                        <th>Type</th>
                        <th>Status</th>
                        ${admin ? '<th>Actions</th>' : ""}
                    </tr>
                </thead>

                <tbody>
                    ${list.map(b => `
                        <tr>
                            <td><b>${esc(b.child)}</b></td>
                            <td>${esc(b.parent)}</td>
                            <td>${esc(b.date)}</td>
                            <td>${esc(b.type)}</td>
                            <td>${statusTag(b.status)}</td>

                            ${admin ? `
                                <td>
                                    <div class="actions">
                                        ${b.status === "Pending" ? `
                                            <button class="mini" data-booking-action="Approved" data-id="${b.id}">Approve</button>
                                            <button class="mini danger" data-booking-action="Rejected" data-id="${b.id}">Reject</button>
                                        ` : "—"}
                                    </div>
                                </td>
                            ` : ""}
                        </tr>
                    `).join("")}
                </tbody>
            </table>
        </div>
    `;
}

function attendanceHTML() {
    return `
        <div class="panel">
            <div class="panel-head">
                <h3>Daily attendance</h3>
                <span class="tag">${today()}</span>
            </div>

            <div class="notice">Select a child and mark attendance for today.</div>

            <div class="toolbar">
                <select id="attendanceChild">
                    <option value="">Choose a child</option>

                    ${db.children.filter(c => c.status === "Approved").map(c => `
                        <option>${esc(c.name)}</option>
                    `).join("")}
                </select>

                <select id="attendanceStatus">
                    <option>Present</option>
                    <option>Absent</option>
                </select>

                <button class="btn primary" id="markAttendance">Save attendance</button>
            </div>

            <div id="attendanceTable">${attendanceTable()}</div>
        </div>
    `;
}

function attendanceTable() {
    let rows = db.attendance.filter(a => a.date === today());

    if (!rows.length) return `<div class="empty">No attendance marked today.</div>`;

    return `
        <div class="table-wrap">
            <table>
                <thead>
                    <tr>
                        <th>Child</th>
                        <th>Date</th>
                        <th>Status</th>
                    </tr>
                </thead>

                <tbody>
                    ${rows.map(a => `
                        <tr>
                            <td>${esc(a.child)}</td>
                            <td>${a.date}</td>
                            <td>${statusTag(a.status)}</td>
                        </tr>
                    `).join("")}
                </tbody>
            </table>
        </div>
    `;
}

function reportsHTML() {
    let approved = db.bookings.filter(b => b.status === "Approved").length;
    let pending = db.bookings.filter(b => b.status === "Pending").length;

    return `
        <div class="report-grid">
            <div class="panel">
                <span class="muted">Total children</span>
                <div class="report-number">${db.children.length}</div>
            </div>

            <div class="panel">
                <span class="muted">Total staff</span>
                <div class="report-number">${db.staff.length}</div>
            </div>

            <div class="panel">
                <span class="muted">Approved bookings</span>
                <div class="report-number">${approved}</div>
            </div>

            <div class="panel">
                <span class="muted">Pending bookings</span>
                <div class="report-number">${pending}</div>
            </div>
        </div>

        <div class="panel">
            <div class="panel-head">
                <h3>Attendance summary (today)</h3>
            </div>

            <p class="muted">
                Present: <b>${db.attendance.filter(a => a.date === today() && a.status === "Present").length}</b>
                &nbsp; | &nbsp;
                Absent: <b>${db.attendance.filter(a => a.date === today() && a.status === "Absent").length}</b>
            </p>

            <button class="btn outline" id="exportBtn">Download records as CSV</button>
        </div>
    `;
}

function statusTag(s) {
    return `<span class="tag ${String(s).toLowerCase()}">${esc(s)}</span>`;
}

function today() {
    return new Date().toISOString().slice(0, 10);
}

function esc(v) {
    return String(v ?? "").replace(/[&<>"']/g, c => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;"
    }[c]));
}

function attachPageEvents() {
    document.querySelectorAll("[data-go]").forEach(b =>
        b.onclick = () => renderPage(b.dataset.go)
    );

    if ($("addChildBtn")) $("addChildBtn").onclick = () => childForm();

    if ($("childSearch")) $("childSearch").oninput = filterChildren;
    if ($("childStatus")) $("childStatus").onchange = filterChildren;

    document.querySelectorAll("[data-edit-child]").forEach(b =>
        b.onclick = () => childForm(Number(b.dataset.editChild))
    );

    document.querySelectorAll("[data-delete-child]").forEach(b =>
        b.onclick = () => deleteChild(Number(b.dataset.deleteChild))
    );

    if ($("addStaffBtn")) $("addStaffBtn").onclick = () => staffForm();

    if ($("staffSearch")) {
        $("staffSearch").oninput = () => {
            $("staffTable").innerHTML = staffTable(
                db.staff.filter(s =>
                    (s.name + s.email + s.role)
                        .toLowerCase()
                        .includes($("staffSearch").value.toLowerCase())
                )
            );

            attachPageEvents();
        };
    }

    document.querySelectorAll("[data-edit-staff]").forEach(b =>
        b.onclick = () => staffForm(Number(b.dataset.editStaff))
    );

    document.querySelectorAll("[data-delete-staff]").forEach(b =>
        b.onclick = () => deleteStaff(Number(b.dataset.deleteStaff))
    );

    if ($("addBookingBtn")) $("addBookingBtn").onclick = () => bookingForm();

    if ($("bookingSearch")) $("bookingSearch").oninput = filterBookings;
    if ($("bookingStatus")) $("bookingStatus").onchange = filterBookings;

    document.querySelectorAll("[data-booking-action]").forEach(b =>
        b.onclick = () => {
            let x = db.bookings.find(x => x.id === Number(b.dataset.id));

            if (x) {
                x.status = b.dataset.bookingAction;
                saveDB(db);
                renderPage("bookings");
                toast("Booking status updated");
            }
        }
    );

    if ($("markAttendance")) $("markAttendance").onclick = markAttendance;
    if ($("exportBtn")) $("exportBtn").onclick = exportCSV;
}

function childForm(id) {
    let c = id ? db.children.find(x => x.id === id) : null;
    editingChild = id || null;

    $("childFormPanel").innerHTML = `
        <div class="panel">
            <div class="panel-head">
                <h3>${c ? "Edit child" : "Add child record"}</h3>
            </div>

            <form id="childForm" class="form-grid">
                <div>
                    <label>Child name</label>
                    <input name="name" required value="${esc(c?.name || "")}">
                </div>

                <div>
                    <label>Age</label>
                    <input name="age" required placeholder="e.g. 3 years" value="${esc(c?.age || "")}">
                </div>

                <div>
                    <label>Parent name</label>
                    <input name="parent" required value="${esc(c?.parent || (currentUser.role === "parent" ? currentUser.name : ""))}" ${currentUser.role === "parent" ? "readonly" : ""}>
                </div>

                <div>
                    <label>Parent email</label>
                    <input name="parentEmail" type="email" required value="${esc(c?.parentEmail || (currentUser.role === "parent" ? currentUser.email : ""))}" ${currentUser.role === "parent" ? "readonly" : ""}>
                </div>

                <div class="wide">
                    <label>Status</label>
                    <select name="status">
                        <option ${c?.status === "Pending" ? "selected" : ""}>Pending</option>
                        <option ${c?.status === "Approved" ? "selected" : ""}>Approved</option>
                        <option ${c?.status === "Rejected" ? "selected" : ""}>Rejected</option>
                    </select>
                </div>

                <div class="wide">
                    <button class="btn primary" type="submit">Save child</button>
                    <button class="btn outline" type="button" id="cancelChild">Cancel</button>
                </div>
            </form>
        </div>
    `;

    $("childForm").onsubmit = e => {
        e.preventDefault();

        let f = new FormData(e.target);
        let v = Object.fromEntries(f.entries());

        if (c) {
            Object.assign(c, v);
        } else {
            db.children.push({
                id: nextId(db.children),
                ...v,
                status: currentUser.role === "parent" ? "Pending" : v.status
            });
        }

        saveDB(db);
        renderPage(currentPage);
        toast("Child record saved");
    };

    $("cancelChild").onclick = () => {
        $("childFormPanel").innerHTML = "";
    };
}

function deleteChild(id) {
    if (!confirm("Delete this child record?")) return;

    db.children = db.children.filter(c => c.id !== id);

    saveDB(db);
    renderPage("children");
    toast("Child record deleted");
}

function filterChildren() {
    let q = $("childSearch").value.toLowerCase();
    let s = $("childStatus").value;

    let list = db.children.filter(c =>
        (c.name + c.parent).toLowerCase().includes(q) &&
        (!s || c.status === s)
    );

    $("childrenTable").innerHTML = childTable(list, true);
    attachPageEvents();
}

function staffForm(id) {
    let s = id ? db.staff.find(x => x.id === id) : null;

    $("staffFormPanel").innerHTML = `
        <div class="panel">
            <h3>${s ? "Edit staff member" : "Add staff member"}</h3>

            <form id="staffForm" class="form-grid">
                <div>
                    <label>Full name</label>
                    <input name="name" required value="${esc(s?.name || "")}">
                </div>

                <div>
                    <label>Position</label>
                    <input name="role" required placeholder="Caregiver" value="${esc(s?.role || "")}">
                </div>

                <div class="wide">
                    <label>Email</label>
                    <input name="email" type="email" required value="${esc(s?.email || "")}">
                </div>

                <div class="wide">
                    <button class="btn primary">Save staff</button>
                    <button class="btn outline" type="button" id="cancelStaff">Cancel</button>
                </div>
            </form>
        </div>
    `;

    $("staffForm").onsubmit = e => {
        e.preventDefault();

        let v = Object.fromEntries(new FormData(e.target));

        if (s) {
            Object.assign(s, v);
        } else {
            db.staff.push({
                id: nextId(db.staff),
                ...v
            });
        }

        saveDB(db);
        renderPage("staff");
        toast("Staff record saved");
    };

    $("cancelStaff").onclick = () => {
        $("staffFormPanel").innerHTML = "";
    };
}

function deleteStaff(id) {
    if (!confirm("Delete this staff record?")) return;

    db.staff = db.staff.filter(s => s.id !== id);

    saveDB(db);
    renderPage("staff");
    toast("Staff record deleted");
}

function bookingForm() {
    let mine = db.children.filter(c =>
        c.parentEmail === currentUser.email && c.status === "Approved"
    );

    if (!mine.length) {
        $("bookingFormPanel").innerHTML = `
            <div class="panel notice">
                You need an approved child registration before creating a booking. Register your child first.
            </div>
        `;
        return;
    }

    $("bookingFormPanel").innerHTML = `
        <div class="panel">
            <h3>New booking request</h3>

            <form id="bookingForm" class="form-grid">
                <div>
                    <label>Child</label>
                    <select name="child">
                        ${mine.map(c => `
                            <option>${esc(c.name)}</option>
                        `).join("")}
                    </select>
                </div>

                <div>
                    <label>Date</label>
                    <input name="date" type="date" min="${today()}" required>
                </div>

                <div class="wide">
                    <label>Daycare plan</label>
                    <select name="type">
                        <option>Full day</option>
                        <option>Half day</option>
                        <option>Hourly</option>
                    </select>
                </div>

                <div class="wide">
                    <button class="btn primary">Submit request</button>
                    <button class="btn outline" type="button" id="cancelBooking">Cancel</button>
                </div>
            </form>
        </div>
    `;

    $("bookingForm").onsubmit = e => {
        e.preventDefault();

        let v = Object.fromEntries(new FormData(e.target));

        db.bookings.push({
            id: nextId(db.bookings),
            ...v,
            parent: currentUser.name,
            status: "Pending"
        });

        saveDB(db);
        renderPage("bookings");
        toast("Booking request submitted");
    };

    $("cancelBooking").onclick = () => {
        $("bookingFormPanel").innerHTML = "";
    };
}

function filterBookings() {
    let q = $("bookingSearch").value.toLowerCase();
    let s = $("bookingStatus").value;

    let list = currentUser.role === "parent" ?
        db.bookings.filter(b => b.parent === currentUser.name) :
        db.bookings;

    list = list.filter(b =>
        (b.child + b.parent).toLowerCase().includes(q) &&
        (!s || b.status === s)
    );

    $("bookingTable").innerHTML = bookingTable(list, currentUser.role === "admin");
    attachPageEvents();
}

function markAttendance() {
    let child = $("attendanceChild").value;

    if (!child) {
        toast("Please choose a child");
        return;
    }

    let status = $("attendanceStatus").value;
    let old = db.attendance.find(a => a.child === child && a.date === today());

    if (old) {
        old.status = status;
    } else {
        db.attendance.push({
            id: nextId(db.attendance),
            child,
            date: today(),
            status
        });
    }

    saveDB(db);
    $("attendanceTable").innerHTML = attendanceTable();
    toast("Attendance saved");
}

function exportCSV() {
    let rows = [
        ["Child", "Age", "Parent", "Status"],
        ...db.children.map(c => [c.name, c.age, c.parent, c.status])
    ];

    let csv = rows.map(r =>
        r.map(v => '"' + String(v).replace(/"/g, '""') + '"').join(",")
    ).join("\n");

    let a = document.createElement("a");

    a.href = URL.createObjectURL(
        new Blob([csv], { type: "text/csv" })
    );

    a.download = "daycare-report.csv";
    a.click();

    URL.revokeObjectURL(a.href);
}

showAuth();
