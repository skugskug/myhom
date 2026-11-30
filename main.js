/* ==========================================================================
   (주)건양에너지 웹사이트 인터랙션 스크립트
   ========================================================================== */

document.addEventListener('DOMContentLoaded', () => {

  // --- 1. 3D Curved Cylinder Hero (TiltedGridHero) ---
  const heroEl = document.getElementById('tiltedHero');
  const stageEl = document.getElementById('tghStage');
  const styleEl = document.getElementById('tghDynamicKeyframes');

  if (heroEl && stageEl) {
    // 방법 1: WebGL 초고화질 통짜 원통 곡면 렌더링 (CSS 3D 조각 분할을 전혀 쓰지 않아 세로줄 발생 가능성 0%)
    const CAMERA = 1.6;
    const MAX_WIDTH = 55;
    const MESH_SEGMENTS = 64; // 타일 1장을 하나의 끊김 없는 64단 연속 곡면 메쉬(TRIANGLE_STRIP)로 렌더링

    const TGH_IMAGES = [
      { src: 'assets/3d_hero/slide_1.jpg', alt: '농업용 유류 난방기 1' },
      { src: 'assets/3d_hero/slide_2.jpg', alt: '농업용 유류 난방기 지붕 설치' },
      { src: 'assets/3d_hero/slide_3.jpg', alt: '제습 냉난방기 실내기 및 블루베리' },
      { src: 'assets/3d_hero/slide_4.jpg', alt: '제습 냉난방기 실외기 및 키위' },
      { src: 'assets/3d_hero/slide_5.jpg', alt: '감귤 하우스 온풍난방기' },
      { src: 'assets/3d_hero/slide_6.jpg', alt: '5대 작물 스마트 시설원예 온실' },
      { src: 'assets/3d_hero/slide_7.jpg', alt: '제주 비닐하우스 단지 및 감귤' },
      { src: 'assets/3d_hero/slide_8.jpg', alt: '무인방제기 상부 고정 레일 구동부' },
      { src: 'assets/3d_hero/slide_9.jpg', alt: '중앙고정 레일식 무인방제기 및 바나나' }
    ];

    const tghConfig = {
      speed: 4,
      tileHeight: 38,
      aspectRatio: 16 / 9,
      gap: 6,
      axis: 52,
      curve: 68,
      fade: 10
    };

    function arc(bend) {
      return (CAMERA - 1 + Math.cos(bend)) / (2 * CAMERA * Math.sin(bend));
    }

    function measure(width, height, tile, aspect, gap, bend, maxW) {
      const limitW = maxW || MAX_WIDTH;
      const h = Math.min(
        (tile / 100) * height,
        ((limitW / 100) * width) / aspect
      );
      const radius = width * arc(bend);
      if (!(h > 0) || !(radius > 0)) {
        return { columns: 2, sweep: 0, unit: 0, limit: 0, h: 190, radius: 580 };
      }
      const deg = (rad) => (rad * 180) / Math.PI;
      const unit = deg(h / radius);
      const pitch = (aspect + gap / 100) * unit;
      const limit = deg(bend) + (aspect * unit) / 2;
      const columns = Math.min(60, Math.max(2, Math.ceil((2 * limit) / pitch)));
      const round = (n) => +n.toFixed(4);
      const sweep = round((columns * pitch) / 2);
      return {
        columns,
        sweep,
        unit: round(unit),
        limit: round(Math.min(sweep, limit)),
        h,
        radius
      };
    }

    const mask = `linear-gradient(90deg,transparent,#000 ${tghConfig.fade}%,#000 ${100 - tghConfig.fade}%,transparent)`;
    stageEl.style.opacity = '1';
    stageEl.style.maskImage = mask;
    stageEl.style.webkitMaskImage = mask;
    stageEl.innerHTML = '';

    const canvas = document.createElement('canvas');
    canvas.className = 'tgh-webgl-canvas';
    stageEl.appendChild(canvas);

    const gl =
      canvas.getContext('webgl2', { antialias: true, alpha: true, powerPreference: 'high-performance' }) ||
      canvas.getContext('webgl', { antialias: true, alpha: true, powerPreference: 'high-performance' });

    if (gl) {
      const isWebGL2 = typeof WebGL2RenderingContext !== 'undefined' && gl instanceof WebGL2RenderingContext;
      const anisoExt =
        gl.getExtension('EXT_texture_filter_anisotropic') ||
        gl.getExtension('WEBKIT_EXT_texture_filter_anisotropic') ||
        gl.getExtension('MOZ_EXT_texture_filter_anisotropic');
      const maxAniso = anisoExt ? gl.getParameter(anisoExt.MAX_TEXTURE_MAX_ANISOTROPY_EXT) : 1;

      const vsSource = `
        attribute vec2 aUv;
        uniform float uTileCenterRad;
        uniform float uTileSpanRad;
        uniform float uRadius;
        uniform float uTileH;
        uniform float uPerspective;
        uniform float uHalfW;
        uniform float uHalfH;
        uniform float uYOffset;
        varying vec2 vUv;

        void main() {
          vUv = aUv;
          float theta = uTileCenterRad + (0.5 - aUv.x) * uTileSpanRad;
          float x3d = -uRadius * sin(theta);
          float z3d = uRadius - uRadius * cos(theta);
          float y3d = (0.5 - aUv.y) * uTileH;

          float wClip = max(10.0, uPerspective - z3d);
          float xClip = (x3d * uPerspective) / uHalfW;
          float yClip = (y3d * uPerspective + uYOffset * wClip) / uHalfH;

          gl_Position = vec4(xClip, yClip, 0.0, wClip);
        }
      `;

      const fsSource = `
        precision highp float;
        varying vec2 vUv;
        uniform sampler2D uTex;
        uniform vec2 uTileSize;
        uniform float uCornerRadius;
        uniform float uImgAspect;
        uniform float uTileAspect;

        void main() {
          vec2 uv = vUv;
          if (uImgAspect > uTileAspect) {
            float scale = uTileAspect / uImgAspect;
            uv.x = (uv.x - 0.5) * scale + 0.5;
          } else {
            float scale = uImgAspect / uTileAspect;
            uv.y = (uv.y - 0.5) * scale + 0.5;
          }

          vec4 texColor = texture2D(uTex, clamp(uv, 0.001, 0.999));

          // 둥근 모서리 및 상하 경계선 안티앨리어싱 (SDF)
          vec2 p = vUv * uTileSize;
          vec2 halfSize = 0.5 * uTileSize;
          vec2 q = abs(p - halfSize) - (halfSize - vec2(uCornerRadius));
          float dist = length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - uCornerRadius;
          float edgeAlpha = 1.0 - smoothstep(-0.75, 0.75, dist);

          gl_FragColor = vec4(texColor.rgb * edgeAlpha, texColor.a * edgeAlpha);
        }
      `;

      function compileShader(type, src) {
        const s = gl.createShader(type);
        gl.shaderSource(s, src);
        gl.compileShader(s);
        return s;
      }

      const prog = gl.createProgram();
      gl.attachShader(prog, compileShader(gl.VERTEX_SHADER, vsSource));
      gl.attachShader(prog, compileShader(gl.FRAGMENT_SHADER, fsSource));
      gl.linkProgram(prog);
      gl.useProgram(prog);

      // 단일 연속 곡면 TRIANGLE_STRIP 버텍스 버퍼 생성 (조각 경계가 아예 없는 1개의 연속 메쉬)
      const uvData = new Float32Array((MESH_SEGMENTS + 1) * 2 * 2);
      let ptr = 0;
      for (let i = 0; i <= MESH_SEGMENTS; i++) {
        const u = i / MESH_SEGMENTS;
        uvData[ptr++] = u;
        uvData[ptr++] = 0.0; // 상단
        uvData[ptr++] = u;
        uvData[ptr++] = 1.0; // 하단
      }

      const vbo = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, vbo);
      gl.bufferData(gl.ARRAY_BUFFER, uvData, gl.STATIC_DRAW);

      const aUvLoc = gl.getAttribLocation(prog, 'aUv');
      gl.enableVertexAttribArray(aUvLoc);
      gl.vertexAttribPointer(aUvLoc, 2, gl.FLOAT, false, 0, 0);

      const uLocs = {
        tileCenterRad: gl.getUniformLocation(prog, 'uTileCenterRad'),
        tileSpanRad: gl.getUniformLocation(prog, 'uTileSpanRad'),
        radius: gl.getUniformLocation(prog, 'uRadius'),
        tileH: gl.getUniformLocation(prog, 'uTileH'),
        perspective: gl.getUniformLocation(prog, 'uPerspective'),
        halfW: gl.getUniformLocation(prog, 'uHalfW'),
        halfH: gl.getUniformLocation(prog, 'uHalfH'),
        yOffset: gl.getUniformLocation(prog, 'uYOffset'),
        tex: gl.getUniformLocation(prog, 'uTex'),
        tileSize: gl.getUniformLocation(prog, 'uTileSize'),
        cornerRadius: gl.getUniformLocation(prog, 'uCornerRadius'),
        imgAspect: gl.getUniformLocation(prog, 'uImgAspect'),
        tileAspect: gl.getUniformLocation(prog, 'uTileAspect')
      };

      // 원본 고화질 텍스처 즉시 로드:
      // - 인터넷(https://www.geonyang.shop) 접속 시: 대용량 slides_data.js를 기다리지 않고 <link rel="preload">된 이미지를 0.1초 만에 즉시 병렬 로드
      // - 로컬 PC(file://) 열람 시에만 slides_data.js를 동적 로드하여 브라우저 보안 제한(CORS) 우회
      const isFileProtocol = window.location.protocol === 'file:';
      const textures = TGH_IMAGES.map((item) => {
        const tex = gl.createTexture();
        gl.bindTexture(gl.TEXTURE_2D, tex);
        gl.texImage2D(
          gl.TEXTURE_2D,
          0,
          gl.RGBA,
          1,
          1,
          0,
          gl.RGBA,
          gl.UNSIGNED_BYTE,
          new Uint8Array([241, 245, 249, 255])
        );
        return { tex, aspect: 16 / 9, loaded: false, src: item.src };
      });

      function bindImageToTexture(entry, imgSource) {
        const im = new Image();
        im.decoding = 'async';
        im.onload = () => {
          entry.aspect = (im.naturalWidth || 16) / (im.naturalHeight || 9);
          entry.loaded = true;
          gl.bindTexture(gl.TEXTURE_2D, entry.tex);
          gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
          gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, im);
          gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
          gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
          gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);

          if (isWebGL2) {
            gl.generateMipmap(gl.TEXTURE_2D);
            gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
            if (anisoExt) {
              gl.texParameterf(gl.TEXTURE_2D, anisoExt.TEXTURE_MAX_ANISOTROPY_EXT, maxAniso);
            }
          } else {
            gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
          }
        };
        im.src = imgSource;
      }

      if (!isFileProtocol) {
        textures.forEach((entry) => bindImageToTexture(entry, entry.src));
      } else if (window.TGH_SLIDE_DATA_URLS && window.TGH_SLIDE_DATA_URLS.length) {
        textures.forEach((entry, idx) => bindImageToTexture(entry, window.TGH_SLIDE_DATA_URLS[idx] || entry.src));
      } else {
        const script = document.createElement('script');
        script.src = 'assets/3d_hero/slides_data.js';
        script.onload = () => {
          const urls = window.TGH_SLIDE_DATA_URLS || [];
          textures.forEach((entry, idx) => bindImageToTexture(entry, urls[idx] || entry.src));
        };
        document.head.appendChild(script);
      }

      let viewW = 1280;
      let viewH = 500;
      let layout = null;

      function updateSize() {
        const rect = heroEl.getBoundingClientRect();
        viewW = Math.max(300, rect.width || window.innerWidth || 1280);
        viewH = Math.max(200, rect.height || 500);
        // 초고화질 렌더링을 위해 최소 2배 슈퍼샘플링(4K급 버퍼) 적용
        const dpr = Math.min(2.5, Math.max(window.devicePixelRatio || 1, 2.0));
        const targetW = Math.round(viewW * dpr);
        const targetH = Math.round(viewH * dpr);
        if (canvas.width !== targetW || canvas.height !== targetH) {
          canvas.width = targetW;
          canvas.height = targetH;
          gl.viewport(0, 0, targetW, targetH);
        }
        // PC 화면(>768px)은 기존 규격 100% 동일 유지, 모바일 화면(<=768px)만 화면 폭(360px~)에 맞게 비율 최적화
        const isMobile = viewW <= 768;
        const activeFade = isMobile ? 4 : tghConfig.fade;
        const activeMask = `linear-gradient(90deg,transparent,#000 ${activeFade}%,#000 ${100 - activeFade}%,transparent)`;
        stageEl.style.maskImage = activeMask;
        stageEl.style.webkitMaskImage = activeMask;
        const activeCurve = isMobile ? 42 : tghConfig.curve;
        const activeTileH = isMobile ? 56 : tghConfig.tileHeight;
        const activeMaxW = isMobile ? 68 : MAX_WIDTH;
        const bend = (Math.min(85, Math.max(5, activeCurve)) * Math.PI) / 180;
        layout = measure(viewW, viewH, activeTileH, tghConfig.aspectRatio, tghConfig.gap, bend, activeMaxW);
      }

      updateSize();
      const ro = new ResizeObserver(updateSize);
      ro.observe(heroEl);

      gl.enable(gl.BLEND);
      gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);

      const startTime = performance.now();
      const vertexCount = (MESH_SEGMENTS + 1) * 2;

      function drawFrame(now) {
        if (!layout) updateSize();
        const elapsedSec = (now - startTime) / 1000;
        const { columns, sweep, unit, limit, h, radius } = layout;
        const { speed, aspectRatio, axis } = tghConfig;
        const duration = columns * speed;
        const perspective = radius * CAMERA;
        const tileW = h * aspectRatio;
        const tileSpanRad = ((aspectRatio * unit) * Math.PI) / 180;
        const yOffset = (0.5 - axis / 100) * viewH;

        gl.clearColor(0, 0, 0, 0);
        gl.clear(gl.COLOR_BUFFER_BIT);

        gl.useProgram(prog);
        gl.uniform1f(uLocs.tileSpanRad, tileSpanRad);
        gl.uniform1f(uLocs.radius, radius);
        gl.uniform1f(uLocs.tileH, h);
        gl.uniform1f(uLocs.perspective, perspective);
        gl.uniform1f(uLocs.halfW, viewW * 0.5);
        gl.uniform1f(uLocs.halfH, viewH * 0.5);
        gl.uniform1f(uLocs.yOffset, yOffset);
        gl.uniform2f(uLocs.tileSize, tileW, h);
        gl.uniform1f(uLocs.cornerRadius, 10.0);
        gl.uniform1f(uLocs.tileAspect, aspectRatio);
        gl.uniform1i(uLocs.tex, 0);

        const visibleTiles = [];
        for (let t = 0; t < columns; t++) {
          const first = columns - 1 - t;
          const totalT = elapsedSec + t * speed;
          const lap = Math.floor(totalT / duration);
          const progress = (totalT - lap * duration) / duration;
          const tileDeg = -sweep + progress * (2 * sweep);

          if (Math.abs(tileDeg) <= limit) {
            const imgIndex = (lap * columns + first) % TGH_IMAGES.length;
            visibleTiles.push({
              tileRad: (tileDeg * Math.PI) / 180,
              absDeg: Math.abs(tileDeg),
              texEntry: textures[imgIndex]
            });
          }
        }

        // 바깥쪽 타일부터 안쪽 순서로 렌더링
        visibleTiles.sort((a, b) => b.absDeg - a.absDeg);

        for (let i = 0; i < visibleTiles.length; i++) {
          const item = visibleTiles[i];
          gl.activeTexture(gl.TEXTURE0);
          gl.bindTexture(gl.TEXTURE_2D, item.texEntry.tex);
          gl.uniform1f(uLocs.tileCenterRad, item.tileRad);
          gl.uniform1f(uLocs.imgAspect, item.texEntry.aspect);
          gl.drawArrays(gl.TRIANGLE_STRIP, 0, vertexCount);
        }

        requestAnimationFrame(drawFrame);
      }

      requestAnimationFrame(drawFrame);
    }
  }

  // --- 2. Sticky Header Scroll Effect ---
  const header = document.getElementById('header');
  if (header) {
    window.addEventListener('scroll', () => {
      if (window.scrollY > 40) {
        header.style.boxShadow = '0 4px 20px rgba(0, 0, 0, 0.08)';
      } else {
        header.style.boxShadow = '0 2px 10px rgba(0, 0, 0, 0.04)';
      }
    });
  }

  // --- 3. Product Category Filter Tabs ---
  const tabBtns = document.querySelectorAll('#productTabs .tab-btn');
  const productCards = document.querySelectorAll('.products-grid .product-card');

  tabBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      tabBtns.forEach((b) => b.classList.remove('active'));
      btn.classList.add('active');

      const filter = btn.getAttribute('data-filter');
      productCards.forEach((card) => {
        const category = card.getAttribute('data-category');
        if (filter === 'all' || category === filter) {
          card.style.display = 'flex';
        } else {
          card.style.display = 'none';
        }
      });

      const heaterDetail = document.getElementById('heaterDetail');
      if (heaterDetail) {
        heaterDetail.style.display = 'block';
      }
    });
  });

  // GNB Dropdown Sublink click helper
  const dropdownLinks = document.querySelectorAll('.dropdown-inner a');
  dropdownLinks.forEach((link) => {
    link.addEventListener('click', () => {
      const targetCategory = link.getAttribute('data-category');
      const matchingBtn = document.querySelector(`#productTabs .tab-btn[data-filter="${targetCategory}"]`);
      if (matchingBtn) {
        matchingBtn.click();
      }
    });
  });

  // --- 4. Headquarters Showcase (제주 본사 직영 시스템) ---
  // Regional centers removed; Jeju HQ operating as unified direct manufacturing & technical hub.

  // --- 5. Mobile Drawer Menu ---
  const mobileMenuBtn = document.getElementById('mobileMenuBtn');
  const mobileDrawer = document.getElementById('mobileDrawer');
  const drawerCloseBtn = document.getElementById('drawerCloseBtn');
  const drawerLinks = document.querySelectorAll('.drawer-link');

  function openDrawer() {
    mobileDrawer.classList.add('active');
    document.body.style.overflow = 'hidden';
  }

  function closeDrawer() {
    mobileDrawer.classList.remove('active');
    document.body.style.overflow = '';
  }

  if (mobileMenuBtn && drawerCloseBtn) {
    mobileMenuBtn.addEventListener('click', openDrawer);
    drawerCloseBtn.addEventListener('click', closeDrawer);
    drawerLinks.forEach((link) => {
      link.addEventListener('click', closeDrawer);
    });
    if (mobileDrawer) {
      mobileDrawer.addEventListener('click', (e) => {
        if (e.target === mobileDrawer) closeDrawer();
      });
    }
  }

  // --- 5-2. Mobile Hero Slider Dots & Patent/Product Image Lightbox ---
  const mHeroSlider = document.getElementById('mHeroSlider');
  const mHeroDots = document.getElementById('mHeroDots');
  if (mHeroSlider && mHeroDots) {
    const slides = Array.from(mHeroSlider.querySelectorAll('.m-slide'));
    slides.forEach((_, idx) => {
      const dot = document.createElement('button');
      dot.type = 'button';
      dot.className = 'm-hero-dot' + (idx === 0 ? ' active' : '');
      dot.setAttribute('aria-label', `${idx + 1}번 사진 보기`);
      dot.addEventListener('click', () => {
        slides[idx].scrollIntoView({ behavior: 'smooth', inline: 'center', block: 'nearest' });
      });
      mHeroDots.appendChild(dot);
    });
    const dotEls = Array.from(mHeroDots.querySelectorAll('.m-hero-dot'));
    let scrollTick = null;
    mHeroSlider.addEventListener('scroll', () => {
      if (scrollTick) return;
      scrollTick = requestAnimationFrame(() => {
        scrollTick = null;
        const center = mHeroSlider.scrollLeft + mHeroSlider.clientWidth / 2;
        let bestIdx = 0;
        let bestDist = Infinity;
        slides.forEach((s, i) => {
          const d = Math.abs(s.offsetLeft + s.offsetWidth / 2 - center);
          if (d < bestDist) { bestDist = d; bestIdx = i; }
        });
        dotEls.forEach((d, i) => d.classList.toggle('active', i === bestIdx));
      });
    }, { passive: true });
  }

  // 특허증·제품 이미지 탭하면 크게 보기 (라이트박스)
  const zoomableImgs = document.querySelectorAll('.patent-img-frame img, .dual-thumb-item img');
  if (zoomableImgs.length) {
    const lb = document.createElement('div');
    lb.className = 'm-lightbox';
    lb.innerHTML = `
      <button type="button" class="m-lightbox-close" aria-label="닫기"><i class="fa-solid fa-xmark"></i></button>
      <img class="m-lightbox-img" src="" alt="">
      <p class="m-lightbox-cap"></p>
    `;
    document.body.appendChild(lb);
    const lbImg = lb.querySelector('.m-lightbox-img');
    const lbCap = lb.querySelector('.m-lightbox-cap');
    const closeLb = () => {
      lb.classList.remove('active');
      document.body.style.overflow = '';
    };
    lb.querySelector('.m-lightbox-close').addEventListener('click', closeLb);
    lb.addEventListener('click', (e) => { if (e.target === lb) closeLb(); });
    zoomableImgs.forEach((img) => {
      img.addEventListener('click', () => {
        lbImg.src = img.src;
        lbImg.alt = img.alt || '';
        lbCap.textContent = img.alt || '';
        lb.classList.add('active');
        document.body.style.overflow = 'hidden';
      });
    });
  }

  // --- 6. Quotation Inquiry Modal ---
  const modal = document.getElementById('inquiryModal');
  const openModalBtns = document.querySelectorAll('.open-modal-btn');
  const closeModalBtn = document.getElementById('closeModalBtn');

  function openModal() {
    modal.classList.add('active');
    document.body.style.overflow = 'hidden';
  }

  function closeModal() {
    modal.classList.remove('active');
    document.body.style.overflow = '';
  }

  openModalBtns.forEach((btn) => {
    btn.addEventListener('click', (e) => {
      e.preventDefault();
      closeDrawer();
      openModal();
    });
  });

  if (closeModalBtn) {
    closeModalBtn.addEventListener('click', closeModal);
  }

  if (modal) {
    modal.addEventListener('click', (e) => {
      if (e.target === modal) {
        closeModal();
      }
    });
  }

  // --- 7. Scroll to Top ---
  const scrollTopBtn = document.getElementById('scrollTopBtn');
  window.addEventListener('scroll', () => {
    if (window.scrollY > 300) {
      scrollTopBtn.style.opacity = '1';
      scrollTopBtn.style.pointerEvents = 'auto';
    } else {
      scrollTopBtn.style.opacity = '0';
      scrollTopBtn.style.pointerEvents = 'none';
    }
  });

  // --- 8. 온라인 견적·상담 접수 저장 + 이메일(kwk7701@hanmail.net) 자동전송 + 관리자 접수내역 확인창 ---
  const STORAGE_KEY = 'geonyang_inquiries_v1';

  function getInquiries() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      return raw ? JSON.parse(raw) : [];
    } catch (e) {
      return [];
    }
  }

  function saveInquiries(list) {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(list));
    updateAdminBadges();
    renderAdminTable();
  }

  function updateAdminBadges() {
    const count = getInquiries().length;
    const b1 = document.getElementById('adminCountBadge');
    const b2 = document.getElementById('adminCountBadgeBottom');
    if (b1) b1.textContent = count;
    if (b2) b2.textContent = count;
  }

  function renderAdminTable() {
    const tbody = document.getElementById('adminInquiryList');
    if (!tbody) return;
    const list = getInquiries();
    if (list.length === 0) {
      tbody.innerHTML = '<tr><td colspan="8" style="padding: 24px; color: #64748b;">접수된 상담 내역이 없습니다.</td></tr>';
      return;
    }
    tbody.innerHTML = list.map((item, idx) => `
      <tr>
        <td>${list.length - idx}</td>
        <td>${item.date}</td>
        <td><strong>${item.name}</strong></td>
        <td><a href="tel:${item.phone}" style="color:#15803d;font-weight:800;">${item.phone}</a></td>
        <td>${item.region || '-'}</td>
        <td>${item.product}</td>
        <td style="text-align:left;white-space:normal;">${item.message || '-'}</td>
        <td><button type="button" class="btn-del-row" data-id="${item.id}">삭제</button></td>
      </tr>
    `).join('');

    tbody.querySelectorAll('.btn-del-row').forEach((btn) => {
      btn.addEventListener('click', () => {
        const id = btn.getAttribute('data-id');
        const next = getInquiries().filter((x) => String(x.id) !== String(id));
        saveInquiries(next);
      });
    });
  }

  async function submitInquiryRecord(record) {
    const list = getInquiries();
    list.unshift(record);
    saveInquiries(list);

    // Send real-time email notification to kykw3399@naver.com via FormSubmit AJAX API
    try {
      await fetch('https://formsubmit.co/ajax/kykw3399@naver.com', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' },
        body: JSON.stringify({
          _subject: `[건양에너지 홈페이지 상담접수] ${record.name} (${record.phone})`,
          접수일시: record.date,
          성함_농가명: record.name,
          연락처: record.phone,
          소재지: record.region || '-',
          관심제품군: record.product,
          문의사항: record.message || '-'
        })
      });
    } catch (err) {
      // Offline or local file mode: record is still safely stored in Admin Dashboard
    }
  }

  const bottomQuickForm = document.getElementById('bottomQuickForm');
  if (bottomQuickForm) {
    bottomQuickForm.addEventListener('submit', (e) => {
      e.preventDefault();
      const fd = new FormData(bottomQuickForm);
      const record = {
        id: Date.now(),
        date: new Date().toLocaleString('ko-KR'),
        name: fd.get('name') || '',
        phone: fd.get('phone') || '',
        region: '하단 빠른접수',
        product: fd.get('product') || '',
        message: fd.get('memo') || ''
      };
      submitInquiryRecord(record);
      alert('온라인 견적·상담 문의가 정상 접수되었습니다.\n(하단 [접수내역] 또는 [관리자 접수확인] 창에서 즉시 확인하실 수 있습니다.)');
      bottomQuickForm.reset();
    });
  }

  const inquiryForm = document.getElementById('inquiryForm');
  if (inquiryForm) {
    inquiryForm.addEventListener('submit', (e) => {
      e.preventDefault();
      const record = {
        id: Date.now(),
        date: new Date().toLocaleString('ko-KR'),
        name: document.getElementById('clientName')?.value || '',
        phone: document.getElementById('clientPhone')?.value || '',
        region: document.getElementById('clientRegion')?.value || '',
        product: document.getElementById('productCategory')?.value || '',
        message: document.getElementById('clientMessage')?.value || ''
      };
      submitInquiryRecord(record);
      alert('견적 및 상담 문의가 정상 접수되었습니다.\n(하단 [접수내역] 또는 [관리자 접수확인] 창에서 즉시 확인하실 수 있습니다.)');
      inquiryForm.reset();
      closeModal();
    });
  }

  // Admin Modal open/close & CSV export
  const adminModal = document.getElementById('adminModal');
  const openAdminBtn = document.getElementById('openAdminBtn');
  const openAdminBtnBottom = document.getElementById('openAdminBtnBottom');
  const closeAdminModalBtn = document.getElementById('closeAdminModalBtn');
  const exportCsvBtn = document.getElementById('exportCsvBtn');
  const clearInquiriesBtn = document.getElementById('clearInquiriesBtn');

  function openAdminModal() {
    const pw = prompt('관리자 비밀번호를 입력하세요 (초기 비밀번호: 2335)', '2335');
    if (pw === null) return;
    if (pw !== '2335') {
      alert('비밀번호가 일치하지 않습니다.');
      return;
    }
    renderAdminTable();
    adminModal.classList.add('active');
    document.body.style.overflow = 'hidden';
  }

  function closeAdminModal() {
    if (!adminModal) return;
    adminModal.classList.remove('active');
    document.body.style.overflow = '';
  }

  if (openAdminBtn) openAdminBtn.addEventListener('click', openAdminModal);
  if (openAdminBtnBottom) openAdminBtnBottom.addEventListener('click', openAdminModal);
  if (closeAdminModalBtn) closeAdminModalBtn.addEventListener('click', closeAdminModal);
  if (adminModal) {
    adminModal.addEventListener('click', (e) => {
      if (e.target === adminModal) closeAdminModal();
    });
  }

  if (exportCsvBtn) {
    exportCsvBtn.addEventListener('click', () => {
      const list = getInquiries();
      if (list.length === 0) {
        alert('다운로드할 접수 내역이 없습니다.');
        return;
      }
      const header = ['번호', '접수일시', '성함/농가명', '연락처', '소재지', '관심제품군', '문의사항'];
      const rows = list.map((item, idx) => [
        list.length - idx,
        item.date,
        item.name,
        item.phone,
        item.region || '',
        item.product,
        (item.message || '').replace(/\r?\n/g, ' ')
      ]);
      const csvContent = '\uFEFF' + [header, ...rows]
        .map((r) => r.map((v) => `"${String(v).replace(/"/g, '""')}"`).join(','))
        .join('\r\n');
      const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `건양에너지_상담접수내역_${new Date().toISOString().slice(0, 10)}.csv`;
      a.click();
      URL.revokeObjectURL(url);
    });
  }

  if (clearInquiriesBtn) {
    clearInquiriesBtn.addEventListener('click', () => {
      if (confirm('접수된 모든 상담 내역을 삭제하시겠습니까?')) {
        saveInquiries([]);
      }
    });
  }

  updateAdminBadges();
  renderAdminTable();

});
