"use client";
import { useRouter } from "next/navigation";
import Link from "next/link";
import dynamic from "next/dynamic";
import UserMenu from "@/components/usermenu";
import { motion, type Variants } from 'framer-motion';
import { Card, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { CreditCard, ShoppingBag, Truck, Wrench, CircleEllipsis, ArrowRight } from "lucide-react";
import { useAuth } from "@/components/auth-provider";

const Spline = dynamic(() => import('@splinetool/react-spline'), {
  ssr: false,
  loading: () => <div className="w-full h-full" aria-label="Loading 3D scene" />,
});

const problemCategories = [
  { id: "payment", title: "Payment", description: "Something went wrong with a transfer or payment.", icon: CreditCard },
  { id: "purchase", title: "Purchase", description: "You paid for something and there's a problem.", icon: ShoppingBag },
  { id: "delivery", title: "Delivery", description: "Your order hasn't arrived or something went wrong.", icon: Truck },
  { id: "service", title: "Service", description: "You paid for a service that wasn't delivered properly.", icon: Wrench },
  { id: "other", title: "Other", description: "Something else happened.", icon: CircleEllipsis },
];

const containerVariants: Variants = {
  hidden: { opacity: 0 },
  show: {
    opacity: 1,
    transition: { staggerChildren: 0.1 }
  }
};

const itemVariants: Variants = {
  hidden: { opacity: 0, y: 20 },
  show: { opacity: 1, y: 0, transition: { type: "spring", stiffness: 300, damping: 24 } }
};

export default function Home() {
  const router = useRouter();
  const { user } = useAuth();

  const handleCategoryClick = (id: string) => {
    // This is where we will route them to the AI workflow
    router.push(`/workflow?category=${id}`);
  };

  return (
    <main className="min-h-screen bg-[#09090b] text-zinc-50 flex flex-col items-center selection:bg-blue-500/30">
      
     {/* Premium Navbar */}
<nav className="w-full max-w-6xl flex justify-between items-center p-6 z-50">
  <div className="font-bold text-xl tracking-tight flex items-center gap-2">
    <div className="w-6 h-6 bg-blue-600 rounded-md" />
    NaijaFix
  </div>
  <div className="flex gap-6 text-sm font-medium text-zinc-400 items-center">
    {user ? (
      <>
        <Link href="/cases" className="hover:text-zinc-50 transition-colors">Cases</Link>
        <UserMenu />
      </>
    ) : (
      <Button onClick={() => router.push("/login")} className="bg-blue-600 text-white hover:bg-blue-700">
        Sign In
      </Button>
    )}
  </div>
</nav>

     {/* 3D Centerpiece */}
      <motion.div 
        initial={{ opacity: 0, scale: 0.9 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 1, ease: "easeOut" }}
        className="w-full h-[40vh] md:h-[45vh] max-w-4xl relative mt-4 cursor-grab active:cursor-grabbing"
      >
        <Spline scene="https://prod.spline.design/USzYyeyWr4MVNu70/scene.splinecode" />
      </motion.div>

      {/* Hero Content */}
      <motion.div 
        initial={{ opacity: 0, y: 30 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.8, delay: 0.2 }}
        className="text-center z-10 max-w-2xl px-6 -mt-8 mb-16"
      >
        <h1 className="text-5xl md:text-6xl font-extrabold tracking-tight mb-6 leading-tight">
          Something went wrong.<br/>
          <span className="text-blue-500">Let's fix it.</span>
        </h1>
        <p className="text-lg md:text-xl text-zinc-400 mb-8 font-light">
          Tell us what happened and we'll help you find your next step.
        </p>
        <Button 
          size="lg" 
          className="bg-blue-600 hover:bg-blue-700 text-white rounded-full px-8 h-14 text-base shadow-[0_0_40px_-10px_rgba(37,99,235,0.5)] transition-all hover:shadow-[0_0_60px_-15px_rgba(37,99,235,0.7)]"
          onClick={() => document.getElementById('categories')?.scrollIntoView({ behavior: 'smooth' })}
        >
          Resolve a Problem <ArrowRight className="ml-2 w-5 h-5" />
        </Button>
      </motion.div>

      {/* Problem Selection Section */}
      <div id="categories" className="w-full max-w-5xl px-6 pb-24 pt-12 border-t border-zinc-800/50">
        <div className="text-center mb-12">
          <h3 className="text-xs font-bold tracking-[0.2em] text-zinc-500 uppercase mb-2">How can we help?</h3>
        </div>

        <motion.div 
          variants={containerVariants}
          initial="hidden"
          whileInView="show"
          viewport={{ once: true, margin: "-100px" }}
          className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5"
        >
          {problemCategories.map((category) => {
            const Icon = category.icon;
            return (
              <motion.div key={category.id} variants={itemVariants}>
                <Card 
                  onClick={() => handleCategoryClick(category.id)}
                  className="bg-zinc-900/40 border-zinc-800 backdrop-blur-xl hover:bg-zinc-800/80 hover:border-zinc-600 transition-all duration-300 cursor-pointer group h-full"
                >
                  <CardHeader>
                    <div className="w-12 h-12 rounded-full bg-zinc-950/50 flex items-center justify-center mb-4 group-hover:scale-110 transition-transform duration-300 group-hover:bg-blue-500/10">
                      <Icon className="w-6 h-6 text-zinc-400 group-hover:text-blue-500 transition-colors" />
                    </div>
                    <CardTitle className="text-zinc-100 text-xl">{category.title}</CardTitle>
                    <CardDescription className="text-zinc-400 text-sm leading-relaxed mt-2">
                      {category.description}
                    </CardDescription>
                  </CardHeader>
                </Card>
              </motion.div>
            );
          })}
        </motion.div>
      </div>
    </main>
  );
}