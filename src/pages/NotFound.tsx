import { Link } from 'react-router'

export default function NotFound() {
  return (
    <div className="page pad">
      <h1 className="title">ページが みつかりません</h1>
      <Link to="/" className="btn dark">ずかんに もどる</Link>
    </div>
  )
}
