import React, { useEffect, useLayoutEffect, useRef, useState } from 'react'

import {
  CartAndCheckout,
  Classes,
  Community,
  ContactAndJoin,
  Facilities,
  Landing,
  Memberships,
  Nutrition,
  OffersAndDeals,
  OurLocations,
  Product,
  ReviewsAndStories,
  Shop,
  TrainerProfile,
  Trainers,
} from '../pages'
import { goTo } from '../shared/kit/scroll'
import { routeFrom, type Route } from '../shared/site/links'
import { PageTransition, type PageTransitionHandle } from '../shared/site/PageTransition'
import { Preloader } from '../shared/site/Preloader'

/** The size every frame draws at, unless one exports its own. */
export const viewport = 'web'

const ROUTE_STORAGE_KEY = 'rally-last-route'
const PRELOADER_STORAGE_KEY = 'rally-preloader-seen'

function hasSeenPreloader(): boolean {
  try {
    return window.localStorage.getItem(PRELOADER_STORAGE_KEY) === '1'
  } catch {
    return false
  }
}

function markPreloaderSeen() {
  try {
    window.localStorage.setItem(PRELOADER_STORAGE_KEY, '1')
  } catch {
    // Ignore storage errors in restricted private contexts
  }
}

function readSavedRoute(): Route | null {
  const fromHash = routeFrom(window.location.hash)
  let fromStorage: Route | null = null
  try {
    const saved = window.sessionStorage.getItem(ROUTE_STORAGE_KEY)
    fromStorage = saved ? routeFrom(saved) : null
  } catch {
    fromStorage = null
  }
  // In a direct tab, the URL hash is always authoritative; inside an iframe/simulator,
  // the iframe src hash stays fixed so sessionStorage tracks the latest page.
  return ownsAddress() ? fromHash ?? fromStorage : fromStorage ?? fromHash
}

export default function Prototype({ start }: { start?: string }) {
  const [route, setRoute] = useState<Route>(() => {
    if (start) return { page: SCREENS[start] ?? 'home' }
    return readSavedRoute() || { page: 'home' }
  })
  const [showPreloader, setShowPreloader] = useState(() => !start && !hasSeenPreloader())
  const arrived = useRef(false)
  const transitionRef = useRef<PageTransitionHandle>(null)

  // Each move makes a new route object, so choosing the page you are on returns you to its top.
  useLayoutEffect(() => {
    if (!arrived.current) {
      arrived.current = true
      if (!route.id) return
    }
    if (route.id && goTo(route.id, { instant: true })) return
    window.scrollTo(0, 0)
    document.querySelector('main')?.focus({ preventScroll: true })
  }, [route])

  // Opened in a tab of its own, the browser's Back/Forward and hash links move between pages.
  useEffect(() => {
    const follow = () => {
      const next = routeFrom(window.location.hash) ?? { page: 'home' }
      try {
        window.sessionStorage.setItem(ROUTE_STORAGE_KEY, window.location.hash || '#/')
      } catch {
        // Ignore storage errors in restricted private contexts
      }
      setRoute(next)
    }
    window.addEventListener('popstate', follow)
    window.addEventListener('hashchange', follow)
    return () => {
      window.removeEventListener('popstate', follow)
      window.removeEventListener('hashchange', follow)
    }
  }, [])

  const navigate = (href: string) => {
    const next = routeFrom(href)
    if (!next) return

    const applyRoute = () => {
      try {
        window.sessionStorage.setItem(ROUTE_STORAGE_KEY, href)
      } catch {
        // Ignore storage errors
      }
      if (ownsAddress()) window.history.pushState(null, '', href)
      setRoute(next)
    }

    const samePage = next.page === route.page && next.id === route.id
    if (!samePage && transitionRef.current) {
      transitionRef.current.run(applyRoute)
    } else {
      applyRoute()
    }
  }

  const content = (() => {
    switch (route.page) {
      case 'locations':
        return <OurLocations onNavigate={navigate} />
      case 'offers':
        return <OffersAndDeals onNavigate={navigate} />
      case 'reviews':
        return <ReviewsAndStories onNavigate={navigate} />
      case 'nutrition':
        return <Nutrition onNavigate={navigate} />
      case 'community':
        return <Community onNavigate={navigate} />
      case 'trainers':
        return <Trainers onNavigate={navigate} />
      case 'trainer':
        return <TrainerProfile coach={route.id ?? 'omar'} onNavigate={navigate} />
      case 'classes':
        return <Classes classType={route.id ?? ''} onNavigate={navigate} />
      case 'facilities':
        return <Facilities onNavigate={navigate} />
      case 'memberships':
        return <Memberships onNavigate={navigate} />
      case 'shop':
        return <Shop category={route.id ?? ''} onNavigate={navigate} />
      case 'shop-nutrition':
        return <Shop category={route.id ?? 'nutrition'} onNavigate={navigate} />
      case 'product':
        return <Product product={route.id ?? 'oversized-training-tee'} state="default" onNavigate={navigate} />
      case 'cart':
        return <CartAndCheckout step={route.id === 'checkout' ? 'checkout' : 'bag'} sample={false} onNavigate={navigate} />
      case 'contact':
        return <ContactAndJoin onNavigate={navigate} />
      default:
        return <Landing onNavigate={navigate} />
    }
  })()

  return (
    <>
      {showPreloader && (
        <Preloader
          onComplete={() => {
            markPreloaderSeen()
            setShowPreloader(false)
          }}
        />
      )}
      <PageTransition ref={transitionRef} />
      {content}
    </>
  )
}

const SCREENS: Record<string, Route['page']> = {
  gdHWbetaiyJYeTL57sSv5w: 'locations',
  kaLTyMYZi3oQhz7kPEZVnx: 'offers',
  fL6syps2jqp3FkZKNWEuWv: 'reviews',
  sDgrXYfAQbFTgNT9NCqevy: 'trainers',
  niEXpgVH3kjWj5khoCL2Qi: 'trainer',
  wPhq3EmxZ6Q4qG1Ynjt8ds: 'classes',
  n83dV9fnfLgq2croktnEW8: 'facilities',
  kMoHY6fUuGYUwT5U6qZURy: 'memberships',
  qGau2obt1ZvZ1Z4D8L8Mhi: 'shop',
  nNSDuifquA48oyL12zSEUh: 'product',
  bmbg3JiSULJotQZ5PP56Mx: 'cart',
  gtHHJqPmbGyPfcRp3HvHFZ: 'contact',
}

/** False inside a frame, such as the canvas, where the address belongs to somebody else. */
const ownsAddress = () => window.self === window.top
