# 🚀 Leet Ledger

A powerful and seamless Chrome Extension designed to help you track your coding progress and automatically sync it. Keep your problem-solving journey organized and maintain a personal ledger of your achievements with ease.

## ✨ Features
* **Progress Tracking**: Keep a reliable log of your solved problems and notes.
* **Google Sheets Integration**: Automatically sync your data to your personal spreadsheets.
* **Lightweight & Fast**: Built with Vite and TypeScript for optimal browser performance.

## 🛠️ Installation & Setup

Getting started is quick and easy. You don't need any complex build tools to run the extension—just your Google OAuth Client ID!

### 1. Configure the Client ID
Open the `public/manifest.json` file (or the `manifest.json` inside the `dist` folder if you are downloading a pre-built version) and add your own Google OAuth **Client ID** into the `oauth2.client_id` field.

### 2. Load into Chrome
1. Open Google Chrome and navigate to `chrome://extensions/`.
2. Enable **Developer mode** by toggling the switch in the top right corner.
3. Click on the **Load unpacked** button.
4. Select the `dist` folder from this project's directory.

That's it! The extension is now successfully installed and active in your browser.

## 💻 Development (Optional)

If you'd like to contribute or build the project from source, you can do so using [pnpm](https://pnpm.io/):

```bash
# Install dependencies
pnpm install

# Build the extension to the dist/ folder
pnpm run build
```

## 📄 License

This project is open-source and licensed under the [MIT License](LICENSE).