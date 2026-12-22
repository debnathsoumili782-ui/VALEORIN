/* =========================================
   VALÉORIN — SELECTIVE DIAMOND BLOOM
   ========================================= */

import * as THREE from "three";

import { FullScreenQuad } from
    "three/addons/postprocessing/Pass.js";


export function createDiamondGlow(renderer) {

    /* GPU Compatibility */

    if (!renderer.extensions.has(
        "EXT_color_buffer_float"
    )) {

        console.warn(
            "Diamond bloom unavailable on this GPU"
        );

        return {

            render(scene, camera) {
                renderer.render(scene, camera);
            },

            dispose() {}

        };

    }


    /* HDR Render Target */

    const target = new THREE.WebGLRenderTarget(

        1,
        1,

        {
            type: THREE.HalfFloatType,
            depthBuffer: true,
            stencilBuffer: false,
            samples: 0
        }

    );


    const pixel = new THREE.Vector2();


    /* Diamond Glow Shader */

    const material = new THREE.ShaderMaterial({

        depthTest: false,

        depthWrite: false,

        uniforms: {

            frame: {
                value: target.texture
            },

            pixel: {
                value: pixel
            }

        },


        vertexShader: `

            varying vec2 v;

            void main(){

                v = uv;

                gl_Position = vec4(
                    position.xy,
                    0.0,
                    1.0
                );

            }

        `,


        fragmentShader: `

            uniform sampler2D frame;

            uniform vec2 pixel;

            varying vec2 v;


            void main(){

                vec4 base = texture2D(frame, v);

                float glow = 0.0;


                // Diamond highlight sampling

                for(int i = 0; i < 24; i++){

                    float f = float(i) + 0.5;

                    float angle = f * 2.39996;

                    vec2 offset = vec2(

                        cos(angle),
                        sin(angle)

                    ) * pixel * f * 0.38;


                    float mask = texture2D(

                        frame,
                        v + offset

                    ).a;


                    glow += max(

                        mask - 1.0,
                        0.0

                    ) * (1.0 - f / 24.0);

                }


                // Bloom strength

                glow *= 0.025;


                // Original jewellery colour

                float alpha = min(base.a, 1.0);

                vec3 rgb = base.rgb /
                    max(alpha, 0.001);


                gl_FragColor = vec4(rgb, alpha);


                #include <tonemapping_fragment>

                #include <colorspace_fragment>


                // Cool white diamond glow

                gl_FragColor.rgb =

                    gl_FragColor.rgb * alpha +

                    glow * vec3(
                        0.94,
                        0.96,
                        1.0
                    );


                gl_FragColor.a = min(

                    1.0,

                    alpha + glow

                );

            }

        `

    });


    const quad = new FullScreenQuad(material);


    console.log(
        "VALÉORIN | Diamond bloom ready"
    );


    return {

        render(scene, camera) {

            const { width, height } =
                renderer.domElement;

            if (!width || !height) {
                return;
            }


            target.setSize(width, height);


            const ratio =
                renderer.getPixelRatio();


            pixel.set(

                ratio / width,

                ratio / height

            );


            renderer.setRenderTarget(target);

            renderer.render(scene, camera);

            renderer.setRenderTarget(null);

            quad.render(renderer);

        },


        dispose() {

            target.dispose();

            material.dispose();

            quad.dispose();

        }

    };

}