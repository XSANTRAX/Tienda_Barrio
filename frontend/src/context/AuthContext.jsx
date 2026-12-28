import { createContext, useContext, useState } from "react";
import axiosClient from "../api/axiosClient";

const AuthContext = createContext();

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(() => {
    const nombre = sessionStorage.getItem("usuarioNombre");
    const token = sessionStorage.getItem("authToken");
    return token && nombre ? { nombre } : null;
  });

  const login = async (nombreUsuario, password) => {
    const response = await axiosClient.post("/usuarios/login", {
      nombreUsuario,
      password,
    });

    const { token, usuario } = response.data;
    sessionStorage.setItem("authToken", token);
    sessionStorage.setItem("usuarioNombre", usuario.nombre);
    setUser(usuario);
    return usuario;
  };

  const logout = () => {
    sessionStorage.removeItem("authToken");
    sessionStorage.removeItem("usuarioNombre");
    setUser(null);
  };

  return (
    <AuthContext.Provider value={{ user, isAuthenticated: !!user, login, logout }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  return useContext(AuthContext);
}
