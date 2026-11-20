
const DB_KEY = "littleStepsDB";

function defaultDB() {
    return {
        users: [
            {
                id: 1,
                name: "Administrator",
                email: "admin@littlesteps.com",
                password: "admin123",
                role: "admin"
            },
            {
                id: 2,
                name: "Demo Parent",
                email: "parent@demo.com",
                password: "parent123",
                role: "parent"
            },
            {
                id: 3,
                name: "Demo Staff",
                email: "staff@demo.com",
                password: "staff123",
                role: "staff"
            }
        ],

        children: [
            {
                id: 101,
                name: "Aarav Sharma",
                age: "3 years",
                parent: "Demo Parent",
                parentEmail: "parent@demo.com",
                status: "Approved"
            },
            {
                id: 102,
                name: "Mia Kapoor",
                age: "4 years",
                parent: "Demo Parent",
                parentEmail: "parent@demo.com",
                status: "Approved"
            }
        ],

        staff: [
            {
                id: 201,
                name: "Riya Verma",
                role: "Caregiver",
                email: "riya@littlesteps.com"
            },
            {
                id: 202,
                name: "Kabir Singh",
                role: "Assistant",
                email: "kabir@littlesteps.com"
            }
        ],

        bookings: [
            {
                id: 301,
                child: "Aarav Sharma",
                parent: "Demo Parent",
                date: new Date().toISOString().slice(0, 10),
                type: "Full day",
                status: "Approved"
            }
        ],

        attendance: []
    };
}

function getDB() {
    let data = localStorage.getItem(DB_KEY);

    if (!data) {
        let d = defaultDB();
        saveDB(d);
        return d;
    }

    try {
        return JSON.parse(data);
    } catch (e) {
        let d = defaultDB();
        saveDB(d);
        return d;
    }
}

function saveDB(data) {
    localStorage.setItem(DB_KEY, JSON.stringify(data));
}

function nextId(list) {
    return list.length
        ? Math.max(...list.map(x => Number(x.id) || 0)) + 1
        : 1;
}
