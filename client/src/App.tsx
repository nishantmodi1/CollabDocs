import { BrowserRouter } from "react-router-dom"
import RootNavigation from "./routes/RootNavigation"

function App() {
  return (
    <BrowserRouter>
      <RootNavigation />
    </BrowserRouter>
  )
}

export default App
