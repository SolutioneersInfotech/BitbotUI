import { ThemeButton, TradeAstraMark } from "@/components/terminal/shell";
import { useState, useEffect } from "react";
import { useAuth } from "@/hooks/use-auth";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { TrendingUp, Shield, BarChart3, Zap } from "lucide-react";
import { useNavigate } from "react-router-dom";

export default function AuthPage() {
  const { user, login, register, isLoading, error } = useAuth();
  const [loginData, setLoginData] = useState({ email: "", password: "" });
  const [registerData, setRegisterData] = useState({
    email: "",
    password: "",
    firstName: "",
    lastName: "",
  });

  const navigate = useNavigate();

  // ✅ Redirect if already logged in
  useEffect(() => {
    if (user) navigate("/");
  }, [user, navigate]);

  if (user) return null;

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    await login(loginData); // ✅ bas API call, redirect useEffect se hoga
  };

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    await register(registerData); // ✅ bas API call, redirect useEffect se hoga
  };

  return (
    <div className="terminal-auth bg-trading-dark relative flex">
      <div className="absolute top-4 right-4"><ThemeButton /></div>
      {/* Left side - Auth Forms */}
      <div className="w-full lg:w-1/2 flex items-start justify-center self-start p-5 py-16 sm:p-8 sm:py-16">
        <div className="w-full max-w-md space-y-8">
          <div className="text-center">
            <div className="flex items-center justify-center mb-4">
              <h1><TradeAstraMark /></h1>
            </div>
            <p className="text-gray-400">Quantitative research workspace</p>
          </div>

          {/* ✅ Error Message */}
          {error && (
            <p className="text-red-500 text-center text-sm">{error}</p>
          )}

          <Tabs defaultValue="login" className="space-y-6">
            <TabsList className="grid w-full grid-cols-2 bg-trading-card">
              <TabsTrigger value="login">Sign In</TabsTrigger>
              <TabsTrigger value="register">Sign Up</TabsTrigger>
            </TabsList>

            {/* 🔹 Login Form */}
            <TabsContent value="login">
              <Card className="bg-trading-card border-gray-700">
                <CardHeader>
                  <CardTitle className="text-white text-center">
                    Welcome Back
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <form onSubmit={handleLogin} className="space-y-4">
                    <div className="space-y-2">
                      <Label
                        htmlFor="login-email"
                        className="text-gray-300"
                      >
                        Email
                      </Label>
                      <Input
                        id="login-email"
                        type="email"
                        value={loginData.email}
                        onChange={(e) =>
                          setLoginData({
                            ...loginData,
                            email: e.target.value,
                          })
                        }
                        className="bg-trading-dark border-gray-600 text-white focus:border-trading-info"
                        placeholder="Enter your email"
                        required
                      />
                    </div>
                    <div className="space-y-2">
                      <Label
                        htmlFor="login-password"
                        className="text-gray-300"
                      >
                        Password
                      </Label>
                      <Input
                        id="login-password"
                        type="password"
                        value={loginData.password}
                        onChange={(e) =>
                          setLoginData({
                            ...loginData,
                            password: e.target.value,
                          })
                        }
                        className="bg-trading-dark border-gray-600 text-white focus:border-trading-info"
                        placeholder="Enter your password"
                        required
                      />
                    </div>
                    <Button
                      type="submit"
                      className="w-full bg-trading-info hover:bg-blue-600"
                      disabled={isLoading}
                    >
                      {isLoading ? "Loading..." : "Sign In"}
                    </Button>
                  </form>
                </CardContent>
              </Card>
            </TabsContent>

            {/* 🔹 Register Form */}
            <TabsContent value="register">
              <Card className="bg-trading-card border-gray-700">
                <CardHeader>
                  <CardTitle className="text-white text-center">
                    Create Account
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <form onSubmit={handleRegister} className="space-y-4">
                    <div className="grid grid-cols-2 gap-4">
                      <div className="space-y-2">
                        <Label
                          htmlFor="first-name"
                          className="text-gray-300"
                        >
                          First Name
                        </Label>
                        <Input
                          id="first-name"
                          value={registerData.firstName}
                          onChange={(e) =>
                            setRegisterData({
                              ...registerData,
                              firstName: e.target.value,
                            })
                          }
                          className="bg-trading-dark border-gray-600 text-white focus:border-trading-info"
                          placeholder="First name"
                          required
                        />
                      </div>
                      <div className="space-y-2">
                        <Label
                          htmlFor="last-name"
                          className="text-gray-300"
                        >
                          Last Name
                        </Label>
                        <Input
                          id="last-name"
                          value={registerData.lastName}
                          onChange={(e) =>
                            setRegisterData({
                              ...registerData,
                              lastName: e.target.value,
                            })
                          }
                          className="bg-trading-dark border-gray-600 text-white focus:border-trading-info"
                          placeholder="Last name"
                          required
                        />
                      </div>
                    </div>
                    <div className="space-y-2">
                      <Label
                        htmlFor="register-email"
                        className="text-gray-300"
                      >
                        Email
                      </Label>
                      <Input
                        id="register-email"
                        type="email"
                        value={registerData.email}
                        onChange={(e) =>
                          setRegisterData({
                            ...registerData,
                            email: e.target.value,
                          })
                        }
                        className="bg-trading-dark border-gray-600 text-white focus:border-trading-info"
                        placeholder="Enter your email"
                        required
                      />
                    </div>
                    <div className="space-y-2">
                      <Label
                        htmlFor="register-password"
                        className="text-gray-300"
                      >
                        Password
                      </Label>
                      <Input
                        id="register-password"
                        type="password"
                        value={registerData.password}
                        onChange={(e) =>
                          setRegisterData({
                            ...registerData,
                            password: e.target.value,
                          })
                        }
                        className="bg-trading-dark border-gray-600 text-white focus:border-trading-info"
                        placeholder="Create a password"
                        required
                      />
                    </div>
                    <Button
                      type="submit"
                      className="w-full bg-trading-info hover:bg-blue-600"
                      disabled={isLoading}
                    >
                      {isLoading ? "Loading..." : "Create Account"}
                    </Button>
                  </form>
                </CardContent>
              </Card>
            </TabsContent>
          </Tabs>
        </div>
      </div>

      {/* Right side - Hero Section */}
      <div className="hidden lg:flex lg:w-1/2 gradient-bg items-center justify-center p-8">
        <div className="text-center space-y-8 max-w-lg">
          <div>
            <h2 className="text-4xl font-bold text-white mb-4">
              Research with TradeAstra
            </h2>
            <p className="text-xl text-gray-300">
              Inspect markets with Classic charts, technical indicators and published Expert Picks.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
