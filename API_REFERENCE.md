# 📖 API Reference - Movie Recommendation Backend

Complete API documentation for all endpoints.

## Base URL
```
http://localhost:5000/api
```

## Authentication
Add to all protected endpoints:
```
Header: Authorization: Bearer {token}
```

---

## 🔐 Authentication Endpoints

### 1. Register User
```
POST /auth/register
Content-Type: application/json

{
  "username": "johndoe",
  "email": "john@example.com",
  "password": "SecurePass123!"
}

Response: 201 Created
{
  "message": "Check email to verify account"
}
```

**Validation:**
- Username: 3-30 chars
- Email: Valid format
- Password: 8+ chars, 1 uppercase, 1 lowercase, 1 number, 1 special char

---

### 2. Login User
```
POST /auth/login
Content-Type: application/json

{
  "email": "john@example.com",
  "password": "SecurePass123!"
}

Response: 200 OK
{
  "token": "eyJhbGc...",
  "role": "user"
}
```

---

### 3. Verify Email
```
GET /auth/verify-email?token={token}

Response: 200 OK
{
  "message": "Email verified successfully"
}
```

---

### 4. Forgot Password
```
POST /auth/forgot-password
Content-Type: application/json

{
  "email": "john@example.com"
}

Response: 200 OK
{
  "message": "If email exists, link sent"
}
```

---

### 5. Reset Password
```
POST /auth/reset-password
Content-Type: application/json

{
  "token": "{reset_token}",
  "newPassword": "NewPass123!"
}

Response: 200 OK
{
  "message": "Password reset successful"
}
```

---

## 🎥 Movie Endpoints

### 1. List All Movies
```
GET /movies?page=1&limit=10&genre=Action&year=2023&minRating=8&sortBy=rating

Query Parameters:
- page: Page number (default: 1)
- limit: Items per page (default: 10)
- genre: Filter by genre
- year: Filter by year
- minRating: Minimum rating (0-10)
- sortBy: rating|year|latest|title

Response: 200 OK
{
  "success": true,
  "data": [
    {
      "_id": "...",
      "title": "Inception",
      "genre": ["Sci-Fi", "Thriller"],
      "year": 2010,
      "rating": 8.8,
      "director": "Christopher Nolan"
    }
  ],
  "pagination": {
    "currentPage": 1,
    "totalPages": 3,
    "totalMovies": 25,
    "moviesPerPage": 10
  }
}
```

---

### 2. Get Movie Details
```
GET /movies/:movieId

Response: 200 OK
{
  "success": true,
  "data": {
    "_id": "...",
    "title": "Inception",
    "genre": ["Sci-Fi", "Thriller", "Action"],
    "year": 2010,
    "rating": 8.8,
    "director": "Christopher Nolan",
    "description": "...",
    "posterUrl": "...",
    "releaseDate": "2010-07-16",
    "runtime": 148,
    "cast": ["Leonardo DiCaprio", ...],
    "language": "English",
    "country": "USA",
    "totalRatings": 1523,
    "totalReviews": 342
  }
}
```

---

### 3. Search Movies
```
GET /movies/search/:query?page=1&limit=10

Example: /movies/search/inception

Response: 200 OK
{
  "success": true,
  "data": [...],
  "pagination": { ... }
}
```

---

### 4. Get Top Rated Movies
```
GET /movies/top/rated?limit=10

Response: 200 OK
{
  "success": true,
  "data": [...]
}
```

---

### 5. Get Movies by Genre
```
GET /movies/genre/:genre?page=1&limit=10

Example: /movies/genre/Action

Response: 200 OK
{
  "success": true,
  "data": [...],
  "pagination": { ... }
}
```

---

### 6. Create Movie (Admin Only)
```
POST /movies
Authorization: Bearer {token}
Content-Type: application/json

{
  "title": "New Movie",
  "genre": ["Action", "Drama"],
  "year": 2024,
  "rating": 7.5,
  "director": "Director Name",
  "description": "...",
  "posterUrl": "...",
  "releaseDate": "2024-01-01",
  "runtime": 120,
  "cast": ["Actor1", "Actor2"],
  "language": "English",
  "country": "USA"
}

Response: 201 Created
{
  "success": true,
  "message": "Movie created successfully",
  "data": { ... }
}
```

---

### 7. Update Movie (Admin Only)
```
PUT /movies/:movieId
Authorization: Bearer {token}
Content-Type: application/json

{
  "title": "Updated Title",
  "rating": 8.0
}

Response: 200 OK
{
  "success": true,
  "message": "Movie updated successfully",
  "data": { ... }
}
```

---

### 8. Delete Movie (Admin Only)
```
DELETE /movies/:movieId
Authorization: Bearer {token}

Response: 200 OK
{
  "success": true,
  "message": "Movie deleted successfully"
}
```

---

## ⭐ Rating Endpoints

### 1. Add/Update Rating
```
POST /ratings
Authorization: Bearer {token}
Content-Type: application/json

{
  "movieId": "...",
  "rating": 8,
  "review": "Great movie!" (optional)
}

Response: 201 Created
{
  "success": true,
  "message": "Rating added successfully",
  "data": { ... }
}
```

---

### 2. Get User's Ratings
```
GET /ratings/user?page=1&limit=10
Authorization: Bearer {token}

Response: 200 OK
{
  "success": true,
  "data": [
    {
      "_id": "...",
      "movieId": { ... },
      "rating": 8,
      "review": "..."
    }
  ],
  "pagination": { ... }
}
```

---

### 3. Get Movie's Ratings
```
GET /ratings/movie/:movieId?page=1&limit=5

Response: 200 OK
{
  "success": true,
  "averageRating": "8.5",
  "totalRatings": 145,
  "data": [...]
}
```

---

### 4. Get User's Rating for Movie
```
GET /ratings/:movieId
Authorization: Bearer {token}

Response: 200 OK
{
  "success": true,
  "data": {
    "rating": 8,
    "review": "..."
  }
}
```

---

### 5. Delete Rating
```
DELETE /ratings/:ratingId
Authorization: Bearer {token}

Response: 200 OK
{
  "success": true,
  "message": "Rating deleted successfully"
}
```

---

## 📝 Review Endpoints

### 1. Create Review
```
POST /reviews
Authorization: Bearer {token}
Content-Type: application/json

{
  "movieId": "...",
  "title": "Amazing Film",
  "content": "This is a detailed review about the movie...",
  "rating": 9
}

Response: 201 Created
{
  "success": true,
  "message": "Review created successfully",
  "data": { ... }
}
```

---

### 2. Get Movie Reviews
```
GET /reviews/movie/:movieId?page=1&limit=5

Response: 200 OK
{
  "success": true,
  "data": [
    {
      "_id": "...",
      "title": "Amazing Film",
      "content": "...",
      "rating": 9,
      "helpful": 25,
      "notHelpful": 2,
      "userId": { "username": "john" }
    }
  ],
  "pagination": { ... }
}
```

---

### 3. Get User's Reviews
```
GET /reviews/user/reviews?page=1&limit=10
Authorization: Bearer {token}

Response: 200 OK
{
  "success": true,
  "data": [...]
}
```

---

### 4. Update Review
```
PUT /reviews/:reviewId
Authorization: Bearer {token}
Content-Type: application/json

{
  "title": "Updated Title",
  "content": "Updated content...",
  "rating": 8
}

Response: 200 OK
{
  "success": true,
  "message": "Review updated successfully"
}
```

---

### 5. Delete Review
```
DELETE /reviews/:reviewId
Authorization: Bearer {token}

Response: 200 OK
{
  "success": true,
  "message": "Review deleted successfully"
}
```

---

### 6. Mark Review Helpful
```
POST /reviews/:reviewId/helpful

Response: 200 OK
{
  "success": true,
  "message": "Thank you for your feedback",
  "data": { "helpful": 26 }
}
```

---

### 7. Mark Review Not Helpful
```
POST /reviews/:reviewId/not-helpful

Response: 200 OK
{
  "success": true,
  "message": "Thank you for your feedback",
  "data": { "notHelpful": 3 }
}
```

---

## 📋 Watchlist Endpoints

### 1. Add to Watchlist
```
POST /watchlist
Authorization: Bearer {token}
Content-Type: application/json

{
  "movieId": "...",
  "status": "watchlist", (optional: watchlist|watching|completed)
  "priority": "high", (optional: low|medium|high)
  "notes": "Want to watch this" (optional)
}

Response: 201 Created
{
  "success": true,
  "message": "Movie added to watchlist",
  "data": { ... }
}
```

---

### 2. Get Watchlist
```
GET /watchlist?page=1&limit=10&status=watchlist
Authorization: Bearer {token}

Query Parameters:
- status: watchlist|watching|completed (optional)
- page: Page number
- limit: Items per page

Response: 200 OK
{
  "success": true,
  "data": [
    {
      "_id": "...",
      "movieId": { ... },
      "status": "watchlist",
      "priority": "high",
      "notes": "..."
    }
  ],
  "pagination": { ... }
}
```

---

### 3. Update Watchlist Item
```
PUT /watchlist/:watchlistId
Authorization: Bearer {token}
Content-Type: application/json

{
  "status": "watching",
  "priority": "medium",
  "notes": "Watching now"
}

Response: 200 OK
{
  "success": true,
  "message": "Watchlist item updated"
}
```

---

### 4. Remove from Watchlist
```
DELETE /watchlist/:watchlistId
Authorization: Bearer {token}

Response: 200 OK
{
  "success": true,
  "message": "Movie removed from watchlist"
}
```

---

### 5. Get Watchlist Statistics
```
GET /watchlist/stats/summary
Authorization: Bearer {token}

Response: 200 OK
{
  "success": true,
  "data": {
    "watchlist": 15,
    "watching": 3,
    "completed": 42
  }
}
```

---

## 🤖 Recommendation Endpoints

### 1. Genre-Based Recommendations
```
GET /recommendations/genre-based?limit=10
Authorization: Bearer {token}

Response: 200 OK
{
  "success": true,
  "type": "genre-based",
  "message": "Recommendations based on your favorite genres",
  "data": [...]
}
```

---

### 2. Collaborative Filtering
```
GET /recommendations/collaborative?limit=10
Authorization: Bearer {token}

Response: 200 OK
{
  "success": true,
  "type": "collaborative",
  "message": "Recommendations based on similar users",
  "data": [...]
}
```

---

### 3. Trending Movies
```
GET /recommendations/trending?limit=10&days=7

Query Parameters:
- limit: Number of results (default: 10)
- days: Time period (default: 7)

Response: 200 OK
{
  "success": true,
  "type": "trending",
  "message": "Trending movies in the last 7 days",
  "data": [...]
}
```

---

### 4. Popular Movies
```
GET /recommendations/popular?limit=10

Response: 200 OK
{
  "success": true,
  "type": "popular",
  "message": "Most popular movies based on ratings",
  "data": [...]
}
```

---

### 5. Similar Movies
```
GET /recommendations/similar/:movieId?limit=10

Response: 200 OK
{
  "success": true,
  "type": "similar",
  "message": "Movies similar to Inception",
  "baseMovie": {
    "id": "...",
    "title": "Inception",
    "genres": ["Sci-Fi", "Thriller"]
  },
  "data": [...]
}
```

---

### 6. Personalized Recommendations
```
GET /recommendations/personalized?limit=10
Authorization: Bearer {token}

Response: 200 OK
{
  "success": true,
  "type": "personalized",
  "message": "Personalized recommendations for you",
  "data": [...]
}
```

---

### 7. Recommendation Summary
```
GET /recommendations/summary
Authorization: Bearer {token}

Response: 200 OK
{
  "success": true,
  "message": "Recommendation summary",
  "data": {
    "topRated": [...],
    "trending": [...],
    "byGenre": [...]
  }
}
```

---

## 👤 User Endpoints

### 1. Get User Profile
```
GET /user/profile
Authorization: Bearer {token}

Response: 200 OK
{
  "success": true,
  "message": "User profile accessed",
  "user": {
    "id": "...",
    "username": "johndoe",
    "email": "john@example.com",
    "role": "user"
  }
}
```

---

### 2. Admin Dashboard (Admin Only)
```
GET /admin/dashboard
Authorization: Bearer {admin_token}

Response: 200 OK
{
  "success": true,
  "message": "Admin dashboard accessed",
  "user": { ... }
}
```

---

## ❌ Error Responses

### 400 Bad Request
```json
{
  "message": "Invalid input data"
}
```

### 401 Unauthorized
```json
{
  "message": "Access denied. No token provided."
}
```

### 403 Forbidden
```json
{
  "message": "Admin access required."
}
```

### 404 Not Found
```json
{
  "message": "Movie not found"
}
```

### 500 Internal Server Error
```json
{
  "message": "Something went wrong"
}
```

---

## 📌 Status Codes

| Code | Meaning |
|------|---------|
| 200 | OK - Request succeeded |
| 201 | Created - Resource created |
| 400 | Bad Request - Invalid input |
| 401 | Unauthorized - Auth required |
| 403 | Forbidden - Permission denied |
| 404 | Not Found - Resource not found |
| 500 | Server Error |

---

## 📞 Rate Limiting (Future)

Currently no rate limiting. Future implementation recommended.

---

**Last Updated:** January 7, 2026
**API Version:** 1.0.0
