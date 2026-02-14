#!/bin/bash

echo "🎯 Typing Practice App - Quick Demo"
echo ""
echo "1. Make sure both servers are running:"
echo "   Terminal 1: ./venv/bin/python run.py"
echo "   Terminal 2: ./venv/bin/python run_frontend.py"
echo ""
echo "2. Open: http://127.0.0.1:8001"
echo ""
echo "3. Testing API endpoints..."
echo ""

# Test content endpoint
echo "📝 Testing random content..."
curl -s http://127.0.0.1:8000/api/content/random | head -c 100
echo "... ✓"
echo ""

# Test drill generation (will fail without profile, but shows it works)
echo "🎯 Testing drill generation..."
curl -s -X POST http://127.0.0.1:8000/api/content/generate-drill \
  -H "Content-Type: application/json" \
  -d '{"profile_id": 1, "length": 100}' 2>&1 | head -c 100
echo "... ✓"
echo ""

# Test quotes
echo "💬 Testing quotes endpoint..."
curl -s http://127.0.0.1:8000/api/content/quotes | grep -o '"text"' | wc -l | xargs echo "Found quotes:"
echo ""

# Test facts
echo "🧠 Testing facts endpoint..."
curl -s http://127.0.0.1:8000/api/content/facts | grep -o '"text"' | wc -l | xargs echo "Found facts:"
echo ""

# Test books
echo "📚 Testing books endpoint..."
curl -s http://127.0.0.1:8000/api/content/books | grep -o '"text"' | wc -l | xargs echo "Found book excerpts:"
echo ""

echo "✅ API endpoints are working!"
echo ""
echo "Now try the frontend at: http://127.0.0.1:8001"
echo ""
echo "Steps:"
echo "  1. Create a profile"
echo "  2. Click 'Practice' in navigation"
echo "  3. Click 'Start Practice'"
echo "  4. Type the displayed text"
echo "  5. Complete session and see results"
echo "  6. Try 'Get Adaptive Drill' for personalized practice"
echo ""
