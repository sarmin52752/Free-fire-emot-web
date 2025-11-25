const totalEmotes = 312;
            let currentOffset = 20;

// ===== ULTRA-FAST SERVICE WORKER FOR INSTANT CACHING =====
        if ('serviceWorker' in navigator) {
            // Register immediately (don't wait for load event)
            navigator.serviceWorker.register('/static/sw-fast.js')
                .then(reg => {
                    // Update on reload
                    reg.update();
                    console.log('⚡ Fast SW active');
                })
                .catch(err => console.log('SW failed:', err));
        }

        // ===== SCRIPT FOR SENDING EMOTES =====
        document.addEventListener('DOMContentLoaded', function() {
            const emoteListContainer = document.querySelector('.emote-list');
            const resultBox = document.getElementById('result-box');

            if (!emoteListContainer) return;

            emoteListContainer.addEventListener('click', function(event) {
                if (event.target.classList.contains('send-button')) {
                    const sendButton = event.target;
                    
                    const server = document.getElementById('server').value;
                    const teamCode = document.getElementById('team-code').value.trim();
                    const emoteId = sendButton.getAttribute('data-emote-id');
                    
                    const uidInputs = document.querySelectorAll('.uid-input');
                    const uids = [];
                    uidInputs.forEach(input => {
                        const uidValue = input.value.trim();
                        if (uidValue) {
                            uids.push(uidValue);
                        }
                    });

                    if (!server) {
                        resultBox.textContent = 'Error: Please select a server.';
                        return;
                    }
                    if (!teamCode) {
                        resultBox.textContent = 'Error: Please enter a team code.';
                        return;
                    }
                    if (uids.length === 0) {
                        resultBox.textContent = 'Error: Please enter at least one UID.';
                        return;
                    }
                    
                    resultBox.textContent = 'Sending request...';
                    sendButton.disabled = true;
                    sendButton.textContent = 'Sending...';

                    const payload = {
                        server: server,
                        team_code: teamCode,
                        emote_id: emoteId,
                        uids: uids
                    };
                    
                    fetch('/send_emote', {
                        method: 'POST',
                        headers: {
                            'Content-Type': 'application/json'
                        },
                        body: JSON.stringify(payload)
                    })
                    .then(response => response.json())
                    .then(data => {
                        resultBox.textContent = JSON.stringify(data, null, 2); 
                    })
                    .catch(error => {
                        console.error('Fetch Error:', error);
                        resultBox.textContent = 'Error communicating with the server. See console for details.';
                    })
                    .finally(() => {
                        sendButton.disabled = false;
                        sendButton.textContent = 'Send';
                    });
                }
            });
        });

        // ===== ULTRA-FAST LAZY LOADING WITH ADVANCED CACHING =====
        (function() {
            'use strict';
            
            // Use requestIdleCallback for non-critical work
            const scheduleWork = window.requestIdleCallback || window.setTimeout;
            
            // Aggressive Intersection Observer with 0ms delay
            const imageObserver = new IntersectionObserver((entries) => {
                entries.forEach(entry => {
                    if (entry.isIntersecting) {
                        const img = entry.target;
                        const imgSrc = img.dataset.src;
                        
                        if (imgSrc && !img.src) {
                            // Instant load - no delay
                            img.src = imgSrc;
                            img.classList.add('loaded');
                            img.removeAttribute('data-src');
                            
                            // Cache in localStorage (non-blocking)
                            scheduleWork(() => {
                                try {
                                    sessionStorage.setItem('img_' + imgSrc, '1');
                                } catch(e) {}
                            });
                            
                            imageObserver.unobserve(img);
                        }
                    }
                });
            }, {
                rootMargin: '200px', // Load even earlier
                threshold: 0.01 // Load as soon as visible
            });
            
            // Start observing immediately (no DOMContentLoaded wait)
            if (document.readyState === 'loading') {
                document.addEventListener('DOMContentLoaded', initImages);
            } else {
                initImages();
            }
            
            function initImages() {
                // Use querySelectorAll but process in batches
                const images = document.querySelectorAll('.lazy-emote-image');
                
                // Load first 10 images immediately (above fold)
                for (let i = 0; i < Math.min(10, images.length); i++) {
                    const img = images[i];
                    const src = img.dataset.src;
                    if (src) {
                        img.src = src;
                        img.classList.add('loaded');
                        img.removeAttribute('data-src');
                    }
                }
                
                // Observe rest for lazy loading
                for (let i = 10; i < images.length; i++) {
                    imageObserver.observe(images[i]);
                }
            }
        })();

        // ===== LOAD MORE EMOTES ON DEMAND (EXTREME OPTIMIZATION) =====
        (function() {
            const loadMoreBtn = document.getElementById('load-more-btn');
            const loadingIndicator = document.getElementById('loading-indicator');
            const remainingCount = document.getElementById('remaining-count');
            const emoteList = document.getElementById('emote-list');
            
            // Show load more button if there are more emotes
            if (currentOffset < totalEmotes) {
                const remaining = totalEmotes - currentOffset;
                remainingCount.textContent = remaining;
                loadMoreBtn.style.display = 'inline-block';
            }
            
            loadMoreBtn.addEventListener('click', async function() {
                loadMoreBtn.style.display = 'none';
                loadingIndicator.style.display = 'block';
                
                try {
                    const response = await fetch(`/api/load_more_emotes?offset=${currentOffset}&limit=50`);
                    const data = await response.json();
                    
                    if (data.status === 'success' && data.emotes.length > 0) {
                        // Add new emotes to the list
                        data.emotes.forEach(emote => {
                            const emoteItem = document.createElement('div');
                            emoteItem.className = 'emote-item';
                            emoteItem.setAttribute('data-emote-id', emote.id);
                            emoteItem.style.willChange = 'transform';
                            
                            emoteItem.innerHTML = `
                                <img data-src="/static/images/${emote.image}" 
                                     alt="${emote.name}" 
                                     class="lazy-emote-image" 
                                     loading="lazy" 
                                     decoding="async"
                                     width="80"
                                     height="80">
                                <div class="emote-details">
                                    <p class="emote-name">${emote.name}</p>
                                    <p class="emote-id">ID: ${emote.id}</p>
                                </div>
                                <button class="send-button" data-emote-id="${emote.id}">Send</button>
                            `;
                            
                            emoteList.appendChild(emoteItem);
                        });
                        
                        // Update offset
                        currentOffset += data.emotes.length;
                        
                        // Initialize lazy loading for new images
                        const newImages = document.querySelectorAll('.lazy-emote-image:not([src])');
                        newImages.forEach(img => {
                            const src = img.dataset.src;
                            if (src) {
                                img.src = src;
                                img.classList.add('loaded');
                                img.removeAttribute('data-src');
                            }
                        });
                        
                        // Show button again if more emotes available
                        if (data.has_more) {
                            const remaining = totalEmotes - currentOffset;
                            remainingCount.textContent = remaining;
                            loadMoreBtn.style.display = 'inline-block';
                        }
                    }
                } catch (error) {
                    console.error('Failed to load more emotes:', error);
                    alert('Failed to load more emotes. Please try again.');
                    loadMoreBtn.style.display = 'inline-block';
                } finally {
                    loadingIndicator.style.display = 'none';
                }
            });
        })();

        // ===== HILTOP POPUNDER AD =====
        (function() {
            var script = document.createElement('script');
            script.async = true;
            script.dataset.cfasync = 'false';
            script.src = 'https://poweredby.jads.co/js/jads.js';
            script.dataset.admpid = 'sk-ws-01-J19E7GxKcniZrjq7tL2DxEanzEf2TMhvK3Z1phmJ2esIu2oZEwN6xv1Oj4SJZOOBxR9yTunp_BZhEqyyVlCmLouFZILAow';
            document.body.appendChild(script);
        })();

// External script: https://poweredby.jads.co/js/jads.js