#!/bin/bash

# Imou Camera Control Panel Startup Script

echo "🎥 Starting Imou Camera Control Panel..."

# Check if .env file exists
if [ ! -f .env ]; then
    echo "❌ .env file not found!"
    echo "📝 Please copy .env.example to .env and configure your credentials:"
    echo "   cp .env.example .env"
    echo "   nano .env"
    exit 1
fi

# Check if node_modules exists
if [ ! -d node_modules ]; then
    echo "📦 Installing dependencies..."
    npm install
fi

# Check if dist directory exists (built files)
if [ ! -d dist ]; then
    echo "🔨 Building project..."
    npm run build
fi

# Check if FFmpeg is available
if ! command -v ffmpeg &> /dev/null; then
    echo "⚠️  FFmpeg not found. Recording functionality may not work."
    echo "📥 Install FFmpeg:"
    echo "   macOS: brew install ffmpeg"
    echo "   Ubuntu: sudo apt install ffmpeg"
    echo ""
fi

# Create directories if they don't exist
mkdir -p recordings snapshots public

echo "✅ Setup complete!"
echo ""
echo "🚀 Starting server..."
echo "🌐 Open your browser to: http://localhost:3000"
echo ""

# Start the server
npm run server