// get the ninja-keys element
const ninja = document.querySelector('ninja-keys');

// add the home and posts menu items
ninja.data = [{
    id: "nav-about",
    title: "About",
    section: "Navigation",
    handler: () => {
      window.location.href = "/";
    },
  },{id: "nav-writing",
          title: "Writing",
          description: "",
          section: "Navigation",
          handler: () => {
            window.location.href = "/blog/";
          },
        },{id: "dropdown-lego",
              title: "LEGO",
              description: "",
              section: "Dropdown",
              handler: () => {
                window.location.href = "/projects/lego/";
              },
            },{id: "dropdown-publications",
              title: "publications",
              description: "",
              section: "Dropdown",
              handler: () => {
                window.location.href = "/publications/";
              },
            },{id: "dropdown-teaching",
              title: "teaching",
              description: "",
              section: "Dropdown",
              handler: () => {
                window.location.href = "/teaching/";
              },
            },{id: "nav-bayan-notebook",
          title: "Bayan notebook",
          description: "Tools, sheets, and references for bayan and harmony.",
          section: "Navigation",
          handler: () => {
            window.location.href = "/music/";
          },
        },{id: "dropdown-chess",
              title: "chess",
              description: "",
              section: "Dropdown",
              handler: () => {
                window.location.href = "/chess/";
              },
            },{id: "dropdown-outfit-palette",
              title: "outfit palette",
              description: "",
              section: "Dropdown",
              handler: () => {
                window.location.href = "/color/outfit/";
              },
            },{id: "dropdown-color-palette",
              title: "color palette",
              description: "",
              section: "Dropdown",
              handler: () => {
                window.location.href = "/color/palette/";
              },
            },{id: "dropdown-ditherer",
              title: "ditherer",
              description: "",
              section: "Dropdown",
              handler: () => {
                window.location.href = "/ditherer/";
              },
            },{id: "dropdown-fireplace",
              title: "fireplace",
              description: "",
              section: "Dropdown",
              handler: () => {
                window.location.href = "/fireplace/";
              },
            },{id: "dropdown-kata",
              title: "kata",
              description: "",
              section: "Dropdown",
              handler: () => {
                window.location.href = "/kata/";
              },
            },{id: "post-advent-of-writing-day-1-write-to-think",
        
          title: "Advent of Writing, Day 1: Write to Think",
        
        description: "Joining Advent of Writing to practice concise thinking and daily clarity, starting with Day 1’s prompt and raw draft.",
        section: "Posts",
        handler: () => {
          
            window.location.href = "/blog/2026/advent-of-writing-day-1/";
          
        },
      },{id: "post-self-hosted-privacy-respecting-analytics-for-a-static-blog",
        
          title: "Self-Hosted, Privacy-Respecting Analytics for a Static Blog",
        
        description: "Running cookieless Umami analytics on a home Linux box behind a Cloudflare Tunnel, with reading depth, active time, outbound clicks, daily backups, and uptime tracking.",
        section: "Posts",
        handler: () => {
          
            window.location.href = "/blog/2026/self-hosted-privacy-analytics/";
          
        },
      },{id: "post-writing-rocket-boy",
        
          title: "Writing Rocket Boy",
        
        description: "Writing a sci-fi novel by hand on transit and in cafes, using the snowflake method and a photo-to-Droid ingest loop, and hitting the wall between a one-page and three-page summary.",
        section: "Posts",
        handler: () => {
          
            window.location.href = "/blog/2026/writing-rocket-boy/";
          
        },
      },{id: "post-lego-logbook-from-boxes-to-blender",
        
          title: "LEGO logbook: from boxes to Blender",
        
        description: "Real stud geometry, washed-out colors, a mirrored model, and the same two-brick test.",
        section: "Posts",
        handler: () => {
          
            window.location.href = "/blog/2026/lego-logbook-studio-to-blender/";
          
        },
      },{id: "post-lego-logbook-the-first-reconstruction-pipeline",
        
          title: "LEGO logbook: the first reconstruction pipeline",
        
        description: "An end-to-end pipeline, a start-token bug, and invalid training assemblies.",
        section: "Posts",
        handler: () => {
          
            window.location.href = "/blog/2026/lego-logbook-first-reconstruction-pipeline/";
          
        },
      },{id: "post-trying-to-measure-my-best-work",
        
          title: "Trying to Measure My Best Work",
        
        description: "Intermediate thoughts on a six-week challenge, a weekly automation, and the missing context needed to measure judgment.",
        section: "Posts",
        handler: () => {
          
            window.location.href = "/blog/2026/best-work-stays-recent/";
          
        },
      },{id: "post-clocking-in-to-the-factory",
        
          title: "Clocking In to the Factory",
        
        description: "A year at Perceptron, then south to Factory.",
        section: "Posts",
        handler: () => {
          
            window.location.href = "/blog/2026/time-at-perceptron-ai/";
          
        },
      },{id: "books-the-godfather",
          title: 'The Godfather',
          description: "",
          section: "Books",handler: () => {
              window.location.href = "/books/the_godfather/";
            },},{id: "news-new-website-porting-over-information-throughout-the-next-few-weeks",
          title: 'New website! Porting over information throughout the next few weeks 🚧',
          description: "",
          section: "News",},{id: "news-i-m-eager-to-join-uiuc-in-the-fall-looking-for-spring-summer-work-aligned-with-my-research-interests",
          title: 'I’m eager to join UIUC in the fall! Looking for spring/summer work aligned...',
          description: "",
          section: "News",},{id: "news-i-get-to-spend-spring-summer-in-wa-working-on-data-at-perceptron-ai-the-team-is-great-and-the-problems-are-hard-aligned-with-my-research-interests",
          title: 'I get to spend spring/summer in WA working on data at Perceptron AI!...',
          description: "",
          section: "News",},{id: "news-joined-perceptron-ai-full-time-deferred-phd-program-to-2026",
          title: 'Joined Perceptron AI full time! Deferred PhD program to 2026.',
          description: "",
          section: "News",},{id: "news-joined-factory-in-san-francisco-wrote-a-reflection-on-the-last-year",
          title: 'Joined Factory 🏭 in San Francisco! Wrote a reflection on the last year....',
          description: "",
          section: "News",},{id: "projects-lego",
          title: 'LEGO',
          description: "",
          section: "Projects",handler: () => {
              window.location.href = "/projects/lego/";
            },},{
        id: 'social-email',
        title: 'email',
        section: 'Socials',
        handler: () => {
          window.open("mailto:%72%69%73%75%6B%61@%63%73.%77%61%73%68%69%6E%67%74%6F%6E.%65%64%75", "_blank");
        },
      },{
        id: 'social-github',
        title: 'GitHub',
        section: 'Socials',
        handler: () => {
          window.open("https://github.com/andreyrisukhin", "_blank");
        },
      },{
        id: 'social-linkedin',
        title: 'LinkedIn',
        section: 'Socials',
        handler: () => {
          window.open("https://www.linkedin.com/in/andreyrisukhin", "_blank");
        },
      },{
        id: 'social-scholar',
        title: 'Google Scholar',
        section: 'Socials',
        handler: () => {
          window.open("https://scholar.google.com/citations?user=6OrsxqIAAAAJ", "_blank");
        },
      },{
        id: 'social-x',
        title: 'X',
        section: 'Socials',
        handler: () => {
          window.open("https://twitter.com/AndreyRisuka", "_blank");
        },
      },{
      id: 'light-theme',
      title: 'Change theme to light',
      description: 'Change the theme of the site to Light',
      section: 'Theme',
      handler: () => {
        setThemeSetting("light");
      },
    },
    {
      id: 'dark-theme',
      title: 'Change theme to dark',
      description: 'Change the theme of the site to Dark',
      section: 'Theme',
      handler: () => {
        setThemeSetting("dark");
      },
    },
    {
      id: 'system-theme',
      title: 'Use system default theme',
      description: 'Change the theme of the site to System Default',
      section: 'Theme',
      handler: () => {
        setThemeSetting("system");
      },
    },];
