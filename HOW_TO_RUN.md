# 🚀 How to Run Royal Essence Project

Complete guide to run the Angular frontend and Express backend.

---

## 📋 Prerequisites

Before running the project, ensure you have:

- **Node.js** (v18 or higher recommended)
- **npm** (v10.9.3 or higher)
- **MongoDB** (running locally or MongoDB Atlas connection string)
- **Angular CLI** (will be installed automatically with dependencies)

---

## 🔧 Setup Instructions

### Step 1: Install Root Dependencies

From the project root directory:

```bash
npm install
```

This installs `concurrently` which allows running both frontend and backend together.

---

### Step 2: Install Frontend Dependencies

```bash
cd frontend
npm install
cd ..
```

---

### Step 3: Install Backend Dependencies

```bash
cd backend
npm install
cd ..
```

---

### Step 4: Configure Backend Environment

Create a `.env` file in the `backend/` directory:

```bash
cd backend
```

Create `.env` file with the following variables:

```env
# MongoDB Connection
MONGO_URI=mongodb://localhost:27017/royalessence
# OR use MongoDB Atlas:
# MONGO_URI=mongodb+srv://username:password@cluster.mongodb.net/auraluxe

# Server Configuration
PORT=5000
FRONTEND_ORIGIN=http://localhost:4200

# JWT Secret (generate a random string)
JWT_SECRET=your-super-secret-jwt-key-change-this-in-production

# Admin User (Optional - creates admin on startup)
ADMIN_EMAIL=admin@auraluxe.com
ADMIN_PASSWORD=admin123
ADMIN_NAME=Admin User
```

**Important:** 
- Replace `MONGO_URI` with your MongoDB connection string
- Change `JWT_SECRET` to a secure random string
- Adjust `ADMIN_EMAIL` and `ADMIN_PASSWORD` as needed

---

## 🏃 Running the Project

### Option 1: Run Both Frontend & Backend Together (Recommended)

From the **project root** directory:

```bash
npm run dev
```

This will:
- Start the backend server on `http://localhost:5000`
- Start the Angular frontend on `http://localhost:4200`
- Both run concurrently in the same terminal

---

### Option 2: Run Frontend and Backend Separately

#### Terminal 1 - Backend:

```bash
cd backend
npm run dev
```

Backend will run on: `http://localhost:5000`

#### Terminal 2 - Frontend:

```bash
cd frontend
npm start
```

Frontend will run on: `http://localhost:4200`

---

## 🌐 Access the Application

Once both servers are running:

- **Frontend (Angular):** http://localhost:4200
- **Backend API:** http://localhost:5000/api

---

## 🔍 Verify Everything is Working

1. **Check Backend:**
   - Open http://localhost:5000/api in your browser
   - You should see API responses or error messages (not 404)

2. **Check Frontend:**
   - Open http://localhost:4200
   - You should see the Royal Essence homepage

3. **Test API Connection:**
   - Try logging in or viewing products
   - Check browser console for any errors

---

## 🛠️ Additional Commands

### Frontend Only

```bash
cd frontend

# Development server
npm start

# Build for production
npm run build

# Run tests
npm test

# Watch mode build
npm run watch
```

### Backend Only

```bash
cd backend

# Development mode (with nodemon auto-reload)
npm run dev

# Production mode
npm start
```

---

## ⚙️ Configuration Details

### Frontend Configuration

The frontend is configured to use `/api` as the API endpoint:
- **Proxy Configuration:** A `proxy.conf.json` file is set up to proxy `/api` requests to `http://localhost:5000`
- The Angular dev server automatically uses this proxy in development
- The backend should be running on port 5000
- CORS is also configured in the backend as a fallback

### Backend Configuration

- **Port:** 5000 (configurable via `PORT` in `.env`)
- **API Routes:** All routes are prefixed with `/api`
- **CORS:** Configured to allow frontend origin
- **Database:** MongoDB connection required

---

## 🐛 Troubleshooting

### Backend won't start

1. **Check MongoDB connection:**
   ```bash
   # Verify MongoDB is running
   mongosh
   # Or check your MongoDB Atlas connection string
   ```

2. **Check environment variables:**
   - Ensure `.env` file exists in `backend/` directory
   - Verify `MONGO_URI` is correct

3. **Check port availability:**
   ```bash
   # Windows
   netstat -ano | findstr :5000
   
   # Mac/Linux
   lsof -i :5000
   ```

### Frontend won't start

1. **Check Angular CLI:**
   ```bash
   cd frontend
   npx ng version
   ```

2. **Clear cache and reinstall:**
   ```bash
   cd frontend
   rm -rf node_modules package-lock.json
   npm install
   ```

3. **Check port availability:**
   - Ensure port 4200 is not in use
   - Angular will prompt to use a different port if 4200 is busy

### API Connection Issues

1. **CORS Errors:**
   - Verify `FRONTEND_ORIGIN` in backend `.env` matches your frontend URL
   - Check backend CORS configuration

2. **404 Errors:**
   - Ensure backend is running on port 5000
   - Check that routes are prefixed with `/api`

3. **Network Errors:**
   - Verify both servers are running
   - Check firewall settings
   - Verify MongoDB connection

---

## 📦 Production Build

### Build Frontend for Production

```bash
cd frontend
npm run build
```

Output will be in `frontend/dist/frontend/`

### Run Production Backend

```bash
cd backend
npm start
```

**Note:** Make sure to set `NODE_ENV=production` and use secure environment variables in production.

---

## 🗄️ Database Setup

The backend will automatically:
- Connect to MongoDB on startup
- Create collections as needed
- Create admin user if `ADMIN_EMAIL` and `ADMIN_PASSWORD` are set in `.env`

### Seed Database (Optional)

If you have seed scripts:

```bash
cd backend
node seed.js
```

---

## ✅ Quick Start Checklist

- [ ] Node.js installed
- [ ] MongoDB running or Atlas connection ready
- [ ] Root dependencies installed (`npm install`)
- [ ] Frontend dependencies installed (`cd frontend && npm install`)
- [ ] Backend dependencies installed (`cd backend && npm install`)
- [ ] `.env` file created in `backend/` directory
- [ ] MongoDB connection string configured
- [ ] Run `npm run dev` from root directory
- [ ] Access http://localhost:4200

---

## 🎯 Default Admin Credentials

If you configured admin in `.env`:
- **Email:** (from `ADMIN_EMAIL` in `.env`)
- **Password:** (from `ADMIN_PASSWORD` in `.env`)

**Important:** Change these credentials in production!

---

## 📝 Notes

- The frontend uses Angular 21 with standalone components
- The backend uses Express 5 with MongoDB (Mongoose)
- Both servers support hot-reload in development mode
- All API endpoints are prefixed with `/api`
- CORS is configured for development (adjust for production)

---

**Happy Coding! 🚀**

