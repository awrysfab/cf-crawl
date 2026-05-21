import { useState, useEffect } from 'react';
import axios from 'axios';
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer,
  PieChart, Pie, Cell
} from 'recharts';
import './App.css';

const API_BASE = 'http://localhost:3001/api';

const COLORS = ['#0088FE', '#00C49F', '#FFBB28', '#FF8042', '#8884d8', '#82ca9d'];

function App() {
  const [circles, setCircles] = useState([]);
  const [total, setTotal] = useState(0);
  const [analytics, setAnalytics] = useState({
    sells: null,
    fandom: [],
    rating: [],
    day: []
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [page, setPage] = useState(0);
  const limit = 50;

  useEffect(() => {
    fetchAnalytics();
    fetchCircles(0);
  }, []);

  const fetchCircles = async (offset = 0) => {
    try {
      const res = await axios.get(`${API_BASE}/circles?limit=${limit}&offset=${offset}`);
      setCircles(res.data.circles);
      setTotal(res.data.total);
      setPage(Math.floor(offset / limit));
    } catch (err) {
      console.error('Error fetching circles:', err);
    }
  };

  const fetchAnalytics = async () => {
    try {
      setLoading(true);
      const [sellsRes, fandomRes, ratingRes, dayRes] = await Promise.all([
        axios.get(`${API_BASE}/analytics/sells`),
        axios.get(`${API_BASE}/analytics/fandom`),
        axios.get(`${API_BASE}/analytics/rating`),
        axios.get(`${API_BASE}/analytics/day`)
      ]);
      setAnalytics({
        sells: sellsRes.data,
        fandom: fandomRes.data.slice(0, 10),
        rating: ratingRes.data,
        day: dayRes.data
      });
    } catch (err) {
      setError('Failed to load analytics. Make sure the server is running.');
      console.error('Error fetching analytics:', err);
    } finally {
      setLoading(false);
    }
  };

  const prepareSellsData = () => {
    if (!analytics.sells) return [];
    return [
      { name: 'Comic', value: analytics.sells.sells_comic },
      { name: 'Artbook', value: analytics.sells.sells_artbook },
      { name: 'Novel', value: analytics.sells.sells_novel },
      { name: 'Game', value: analytics.sells.sells_game },
      { name: 'Music', value: analytics.sells.sells_music },
      { name: 'Goods', value: analytics.sells.sells_goods },
      { name: 'Handmade', value: analytics.sells.sells_handmade_crafts },
      { name: 'Magazine', value: analytics.sells.sells_magazine },
    ].filter(item => item.value > 0);
  };

  if (loading) {
    return <div className="loading">Loading analytics...</div>;
  }

  if (error) {
    return <div className="error">{error}</div>;
  }

  return (
    <div className="app">
      <header className="header">
        <h1>Comifuro Circle Analytics</h1>
        <p>Total Circles: <strong>{analytics.sells?.total_circles || 0}</strong></p>
      </header>

      <main className="dashboard">
        <section className="chart-section">
          <h2>Sales Categories</h2>
          <ResponsiveContainer width="100%" height={300}>
            <BarChart data={prepareSellsData()}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="name" />
              <YAxis />
              <Tooltip />
              <Bar dataKey="value" fill="#8884d8" />
            </BarChart>
          </ResponsiveContainer>
        </section>

        <section className="chart-section">
          <h2>Top Fandoms</h2>
          <ResponsiveContainer width="100%" height={300}>
            <BarChart data={analytics.fandom} layout="vertical">
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis type="number" />
              <YAxis dataKey="fandom" type="category" width={100} />
              <Tooltip />
              <Bar dataKey="count" fill="#82ca9d" />
            </BarChart>
          </ResponsiveContainer>
        </section>

        <section className="chart-section half">
          <h2>Rating Distribution</h2>
          <ResponsiveContainer width="100%" height={250}>
            <PieChart>
              <Pie
                data={analytics.rating}
                dataKey="count"
                nameKey="rating"
                cx="50%"
                cy="50%"
                outerRadius={80}
                label
              >
                {analytics.rating.map((entry, index) => (
                  <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                ))}
              </Pie>
              <Tooltip />
              <Legend />
            </PieChart>
          </ResponsiveContainer>
        </section>

        <section className="chart-section half">
          <h2>Day Distribution</h2>
          <ResponsiveContainer width="100%" height={250}>
            <PieChart>
              <Pie
                data={analytics.day}
                dataKey="count"
                nameKey="day"
                cx="50%"
                cy="50%"
                outerRadius={80}
                label
              >
                {analytics.day.map((entry, index) => (
                  <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                ))}
              </Pie>
              <Tooltip />
              <Legend />
            </PieChart>
          </ResponsiveContainer>
        </section>

        <section className="table-section">
          <h2>Circle Data</h2>
          <div className="table-container">
            <table>
              <thead>
                <tr>
                  <th>ID</th>
                  <th>Name</th>
                  <th>Circle Code</th>
                  <th>Fandoms</th>
                  <th>Rating</th>
                  <th>Day</th>
                </tr>
              </thead>
              <tbody>
                {circles.map(circle => (
                  <tr key={circle.id}>
                    <td>{circle.id}</td>
                    <td>{circle.name}</td>
                    <td>{circle.circle_code}</td>
                    <td>{circle.fandoms?.join(', ') || '-'}</td>
                    <td>{circle.rating}</td>
                    <td>{circle.day}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="pagination">
            <button
              onClick={() => fetchCircles((page - 1) * limit)}
              disabled={page === 0}
            >
              Previous
            </button>
            <span>Page {page + 1} of {Math.ceil(total / limit)}</span>
            <button
              onClick={() => fetchCircles((page + 1) * limit)}
              disabled={(page + 1) * limit >= total}
            >
              Next
            </button>
          </div>
        </section>
      </main>
    </div>
  );
}

export default App;
