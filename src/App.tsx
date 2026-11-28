import { BrowserRouter, Route, Routes } from 'react-router'
import Layout from './components/Layout'
import Backup from './pages/Backup'
import CategoryPage from './pages/CategoryPage'
import Detail from './pages/Detail'
import Home from './pages/Home'
import Library from './pages/Library'
import NotFound from './pages/NotFound'
import Photos from './pages/Photos'
import SearchPage from './pages/SearchPage'
import { StoreProvider } from './store/store'

export default function App() {
  return (
    <StoreProvider>
      <BrowserRouter basename={import.meta.env.BASE_URL}>
        <Routes>
          <Route element={<Layout />}>
            <Route path="/" element={<Home />} />
            <Route path="/nakama/:cat" element={<CategoryPage />} />
            <Route path="/sagasu" element={<SearchPage />} />
            <Route path="/w/:id" element={<Detail />} />
            <Route path="/library" element={<Library />} />
            <Route path="/photos" element={<Photos />} />
            <Route path="/hozon" element={<Backup />} />
            <Route path="*" element={<NotFound />} />
          </Route>
        </Routes>
      </BrowserRouter>
    </StoreProvider>
  )
}
