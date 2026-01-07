# 🎬 Movie Recommendation Backend API

A comprehensive REST API backend for a movie recommendation system built with Node.js, Express, and MongoDB.

## ✨ Features

### 🔐 Authentication & Users
- User registration with email verification
- Secure login with JWT tokens
- Password reset functionality
- Role-based access control (user/admin)

### 🎥 Movie Management
- Browse and search movies (public)
- Admin CRUD operations
- Genre and year filtering
- Rating-based sorting
- Text search with pagination

### ⭐ User Interaction
- **Ratings System**: Rate movies 1-10
- **Reviews**: Write detailed reviews with helpful voting
- **Watchlist**: Track movies with status (watchlist/watching/completed)
- **Statistics**: View personal statistics

### 🤖 Recommendation Engine
Seven advanced algorithms:
1. **Genre-Based** - Based on favorite genres
2. **Collaborative Filtering** - Similar user recommendations
3. **Trending** - Hot movies by recent activity
4. **Popular** - Top-rated movies overall
5. **Similar Movies** - Based on genres
6. **Personalized** - Hybrid approach
7. **Summary** - All types at once

## 🚀 Quick Start

### Prerequisites
- Node.js (v14+)
- MongoDB
- npm

### Installation

```bash
# Clone repository
git clone <repo-url>
cd movie-recommendation-backend

# Install dependencies
npm install

# Create .env file
echo "MONGO_URI=mongodb://localhost:27017/movie-app" > .env
echo "JWT_SECRET=your-secret-key" >> .env
echo "PORT=5000" >> .env
echo "SENDGRID_API_KEY=your-sendgrid-key" >> .env
echo "EMAIL_FROM=noreply@movieapp.com" >> .env
echo "FRONTEND_URL=http://localhost:3000" >> .env

# Seed sample movies
node seedMovies.js

# Start server (development)
npm run dev

# Start server (production)
npm start
```

Server will run on `http://localhost:5000`

## 📚 API Endpoints

### Authentication
```
POST   /api/auth/register          - Register new user
POST   /api/auth/login             - Login user
GET    /api/auth/verify-email      - Verify email
POST   /api/auth/forgot-password   - Request password reset
POST   /api/auth/reset-password    - Reset password
```

### Movies
```
GET    /api/movies                 - List all movies (paginated)
GET    /api/movies/:id             - Get movie details
GET    /api/movies/search/:query   - Search movies
GET    /api/movies/top/rated       - Get top-rated movies
GET    /api/movies/genre/:genre    - Movies by genre
POST   /api/movies                 - Create movie (admin)
PUT    /api/movies/:id             - Update movie (admin)
DELETE /api/movies/:id             - Delete movie (admin)
```

### Ratings
```
POST   /api/ratings                - Rate a movie
GET    /api/ratings/user           - Get user's ratings
GET    /api/ratings/movie/:id      - Get movie's ratings
GET    /api/ratings/:movieId       - Get user's rating for movie
DELETE /api/ratings/:id            - Delete rating
```

### Reviews
```
POST   /api/reviews                - Write review
GET    /api/reviews/movie/:id      - Get movie reviews
GET    /api/reviews/user/reviews   - Get user's reviews
PUT    /api/reviews/:id            - Update review
DELETE /api/reviews/:id            - Delete review
POST   /api/reviews/:id/helpful    - Mark helpful
POST   /api/reviews/:id/not-helpful - Mark not helpful
```

### Watchlist
```
POST   /api/watchlist              - Add to watchlist
GET    /api/watchlist              - Get user's watchlist
PUT    /api/watchlist/:id          - Update item
DELETE /api/watchlist/:id          - Remove from watchlist
GET    /api/watchlist/stats/summary - Get statistics
```

### Recommendations
```
GET    /api/recommendations/genre-based      - Genre-based
GET    /api/recommendations/collaborative    - Collaborative
GET    /api/recommendations/trending         - Trending
GET    /api/recommendations/popular          - Popular
GET    /api/recommendations/similar/:id      - Similar movies
GET    /api/recommendations/personalized     - Personalized
GET    /api/recommendations/summary          - All types
```

### User
```
GET    /api/user/profile           - Get profile (protected)
GET    /api/admin/dashboard        - Admin dashboard (admin-only)
```

## 🔑 Authentication

All protected endpoints require JWT token in header:

```
Authorization: Bearer {token}
```

Get token from login response:
```bash
curl -X POST http://localhost:5000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"user@example.com","password":"Password123!"}'
```

## 📊 Sample Data

10 sample movies are included in `seedMovies.js`:
- Inception, The Dark Knight, Shawshank Redemption
- Pulp Fiction, The Matrix, Interstellar
- Parasite, The Godfather, Oppenheimer
- Forrest Gump

Run `node seedMovies.js` to populate database.

## 🛢️ Database Schema

### Users
- username, email, password (hashed)
- role (user/admin), isVerified
- verificationToken, resetToken

### Movies
- title, genre (array), year, rating
- director, description, posterUrl
- releaseDate, runtime, cast
- language, country, budget, boxOffice
- totalRatings, totalReviews

### Ratings
- userId, movieId, rating (1-10)
- review (optional)
- Unique constraint: userId + movieId

### Reviews
- userId, movieId, title, content
- rating (1-10), helpful, notHelpful
- Unique constraint: userId + movieId

### Watchlist
- userId, movieId, status
- status: watchlist/watching/completed
- priority: low/medium/high
- Unique constraint: userId + movieId

## 🔒 Security

- ✅ Passwords hashed with bcrypt (10 rounds)
- ✅ JWT authentication (1-hour expiry)
- ✅ Email verification required
- ✅ Strong password validation (8+ chars, upper, lower, number, special)
- ✅ Role-based access control
- ✅ Input validation with Joi
- ✅ Protected admin endpoints
- ✅ CORS enabled

## ⚙️ Environment Variables

```env
MONGO_URI=mongodb://localhost:27017/movie-app
JWT_SECRET=your-secret-key-here
PORT=5000
SENDGRID_API_KEY=your-sendgrid-key
EMAIL_FROM=noreply@movieapp.com
FRONTEND_URL=http://localhost:3000
NODE_ENV=development
```

## 📦 Dependencies

- **express** (5.2.1) - Web framework
- **mongoose** (9.1.1) - MongoDB ODM
- **jsonwebtoken** (9.0.3) - JWT auth
- **bcryptjs** (3.0.3) - Password hashing
- **joi** (18.0.2) - Data validation
- **cors** (2.8.5) - CORS middleware
- **dotenv** (17.2.3) - Environment config
- **@sendgrid/mail** (8.1.6) - Email service
- **nodemailer** (7.0.12) - Email fallback

## 🧪 Testing

### Test Registration
```bash
curl -X POST http://localhost:5000/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{
    "username": "testuser",
    "email": "test@example.com",
    "password": "Password123!"
  }'
```

### Test Movie Browsing
```bash
curl http://localhost:5000/api/movies
```

### Test Recommendations
```bash
curl -H "Authorization: Bearer {token}" \
  http://localhost:5000/api/recommendations/trending
```

## 📈 Performance

- Pagination support (10-100 items per page)
- Database indexes for fast queries
- Text search with MongoDB indexes
- Aggregation pipelines for complex queries
- Field selection to reduce response size

## 🚀 Deployment

### Production Build
```bash
npm install --production
NODE_ENV=production npm start
```

### Docker Support (Optional)
```dockerfile
FROM node:18-alpine
WORKDIR /app
COPY package*.json ./
RUN npm install --production
COPY . .
CMD ["npm", "start"]
```

## 📝 API Response Format

### Success Response
```json
{
  "success": true,
  "message": "Operation successful",
  "data": {...}
}
```

### Error Response
```json
{
  "message": "Error description"
}
```

### Paginated Response
```json
{
  "success": true,
  "data": [...],
  "pagination": {
    "currentPage": 1,
    "totalPages": 5,
    "totalItems": 50
  }
}
```

## 🐛 Troubleshooting

### MongoDB Connection Error
- Ensure MongoDB is running
- Check MONGO_URI in .env

### Email Verification Not Sending
- Verify SENDGRID_API_KEY
- Check EMAIL_FROM address

### JWT Token Error
- Ensure JWT_SECRET is set in .env
- Token may have expired (1-hour expiry)

## 📄 License

ISC

## 👨‍💻 Author

Movie Recommendation Backend
January 2026

## 📞 Support

For issues and questions, check the PROJECT_REVIEW.md file for detailed documentation.

---

**Status:** ✅ Production Ready | **Version:** 1.0.0
