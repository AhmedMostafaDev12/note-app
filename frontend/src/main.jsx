import React from "react";
import ReactDOM from "react-dom/client";
import { BrowserRouter, Route, Routes } from "react-router-dom";
import Layout from "./components/Layout.jsx";
import Admin from "./pages/Admin.jsx";
import Browse from "./pages/Browse.jsx";
import Courses from "./pages/Courses.jsx";
import NoteDetail from "./pages/NoteDetail.jsx";
import Popular from "./pages/Popular.jsx";
import Upload from "./pages/Upload.jsx";
import "./styles.css";

ReactDOM.createRoot(document.getElementById("root")).render(
  <React.StrictMode>
    <BrowserRouter>
      <Routes>
        <Route element={<Layout />}>
          <Route index element={<Browse />} />
          <Route path="upload" element={<Upload />} />
          <Route path="popular" element={<Popular />} />
          <Route path="courses" element={<Courses />} />
          <Route path="notes/:id" element={<NoteDetail />} />
          <Route path="admin" element={<Admin />} />
          <Route path="*" element={<div className="narrow"><h1 className="hand hand-xl">page not found</h1></div>} />
        </Route>
      </Routes>
    </BrowserRouter>
  </React.StrictMode>
);
