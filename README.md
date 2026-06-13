# Campus Food Delivery Platform

A robust, full-stack food ordering and delivery application designed for seamless local campus dining experiences. This project provides a complete end-to-end flow from restaurant discovery and cart compilation to flexible payment checkouts, real-time stage tracking, and a dedicated restaurant owner dashboard.

---

## 🚀 Technology Stack

### **Frontend**
*   **React JS**: Modern functional architecture with reusable components and React hooks.
*   **Tailwind CSS**: High-performance, utility-first CSS styling for responsive, polished user interfaces.
*   **Fetch API**: Asynchronous network interactions for robust data transfer.
*   **React Context**: Global authentication and session state management.
*   **Lucide React**: Clean, modern vector iconography.

### **Backend**
*   **Django**: Fast, high-level, and secure greenfield web framework.
*   **Django REST Framework (DRF)**: Flexible toolkit for building powerful, standards-compliant Web APIs.

### **Database**
*   **SQLite**: Lightweight, file-based relational SQL database stored directly on your disk for easy local development without complex cloud setups.

### **Version Control & Tooling**
*   **Git & GitHub**: Distributed version control and collaboration.
*   **Vite**: Next-generation frontend tooling and instant Hot Module Replacement (HMR) bundeler.

---

## 📂 System Architecture & File Structure

```text
├── django_backend/               # Django / DRF backend files
│   ├── settings.py               # Django configuration (database, allowed hosts, CORS)
│   ├── urls.py                   # URL routing maps (api entry-points)
│   ├── models.py                 # SQLite database tables schema (Users, Restaurants, Menu Items, Orders, Reviews)
│   ├── serializers.py            # Conversions of database records into serialized JSON representations
│   └── views.py                  # API controllers and backend processing logic
│
├── src/                          # React client application
│   ├── main.tsx                  # Client-side entry mounting root
│   ├── App.tsx                   # Core UI router and core layout shell
│   ├── AuthContext.tsx           # Session container managing login/registration states 
│   ├── RestaurantList.tsx        # Restaurant catalog discovery deck
│   ├── RestaurantMenu.tsx        # Specific restaurant menu catalogs with category filters
│   ├── Cart.tsx                  # Shopping basket aggregation and aggregate subtotaling
│   ├── Checkout.tsx              # Payment processing options screen (Card / Cash on Delivery in Lahore)
│   ├── OrderTracking.tsx         # Active and historic order monitoring pipeline
│   ├── ReviewRestaurant.tsx      # User rating and textual feedback form
│   ├── RestaurantOwnerDashboard.bux # Owner controls for menu adjustments and order state management
│   ├── types.ts                  # Shared TypeScript type definitions and interfaces
│   ├── styles.css                # Global and custom styling rules
│   └── index.css                 # Main utility compilation entrypoint
│
├── backend/
│   └── server.ts                 # Local Node/Vite web server wrapper
│
├── package.json                  # Node.js dependency manager and app scripts
├── vite.config.ts                # Bundler and reverse proxy routing configs
```

---

## 🔄 Frontend-Backend Communication

The frontend and backend interact standardly via secure, stateless JSON payloads:

1.  **Authorization**: Users authenticate and receive a **Token** header from Django's token scheme during registration or login. This token is stored in the React context and injected into all subsequent `Fetch API` headers to identify secure profile scopes.
2.  **Request Pipeline**: React makes HTTP requests (`GET`, `POST`, `PUT`, etc.) to backend view controllers. For example, during checkout, `Checkout.tsx` sends a `POST` request containing current order parameters, and the backend returns a tracking id alongside updated relational records.
3.  **Cross-Origin Resource Sharing (CORS)**: Protected Django REST Framework views are configured to safely communicate with the Vite client by allowing the corresponding localhost origins.

---

## 💻 Local Setup & Installation (VS Code)

Follow these directions to spin up the application on a personal MacBook or Windows computer.

### **Prerequisites**
Ensure your machine has these systems pre-installed:
*   [Node.js](https://nodejs.org/en) (v18 or higher recommended)
*   [Python](https://www.python.org/downloads/) (v3.8 or higher)
*   [Git](https://git-scm.com/downloads)

---

### **Step 1: Setting up the Django Backend**

1.  Open your VS Code terminal and navigate to the backend subdirectory:
    ```bash
    cd django_backend
    ```
2.  Create a fresh Python virtual environment to isolate project packages cleanly:
    ```bash
    # On macOS / Linux:
    python3 -m venv venv
    
    # On Windows:
    python -m venv venv
    ```
3.  Activate your virtual environment:
    ```bash
    # On macOS / Linux:
    source venv/bin/activate
    
    # On Windows:
    venv\Scripts\activate
    ```
4.  Install the required Python and Django modules (pip packages):
    ```bash
    pip install django djangorestframework django-cors-headers
    ```
5.  Perform initial database configurations and apply systemic database migrations to generate your local `db.sqlite3` file:
    ```bash
    python manage.py migrate
    ```
6.  Start your local Django development web server (typically running on `http://127.0.0.1:8000`):
    ```bash
    python manage.py runserver
    ```

---

### **Step 2: Setting up the React Frontend**

1.  Open a **second terminal window** in VS Code, keeping the python backend server running in the first window, and navigate to the root directory folder:
    ```bash
    cd ..
    ```
2.  Install the necessary dependencies to create your local node modules directory:
    ```bash
    npm install
    ```
3.  Launch the local Vite development server:
    ```bash
    npm run dev
    ```
4.  Once started, follow the URL printed in the terminal (typically `http://localhost:3000`) to launch the application directly in your internet browser.

Now your React application is communicating continuously with your local Django endpoint!

---

## 🎨 Styling Methods & Design

*   **Tailwind Architecture**: Structured with clean utilities avoiding bloating, custom components, and arbitrary grids.
*   **Aesthetic Tone**: A tailored slate-gray modern dark appearance, with deliberate use of negative margins, smooth responsive transitions, and elegant typography configurations to keep user visual interest high of any food delivery hub.
*   **Touch Targets & Layouts**: Large 44px active touch controllers supporting single-tap action controls for quick on-the-go browsing experiences.
