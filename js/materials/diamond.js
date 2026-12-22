import * as T from "three";
const diamondEnvironment = {
    value: null
};

const environmentReady = {
    value: false
};

export function setDiamondEnvironment(texture) {

    diamondEnvironment.value = texture;
    environmentReady.value = Boolean(texture);

}
// For the convex, non-indexed round brilliant cut only. Object space is in mm.
export function createDiamondMaterial(

    geometry,

    options = {}

) {
    const pos = geometry.getAttribute("position");
    const points = Array.from({length: pos.count}, (_, i) =>
        new T.Vector3().fromBufferAttribute(pos, i));
    const planes = [];
    for (let i = 0; i < points.length; i += 3) {
        const plane = new T.Plane().setFromCoplanarPoints(
            points[i], points[i+1], points[i+2]
        );
        if (plane.constant > 0) plane.negate();
        if (planes.some(p => p.normal.distanceTo(plane.normal) < 0.0001 &&
            Math.abs(p.constant - plane.constant) < 0.0001)) continue;
        if (points.some(v => plane.distanceToPoint(v) > 0.001))
            throw new Error("Diamond cut must be convex");
        planes.push(plane);
    }
    const facets = planes.map(p => new T.Vector4(
        p.normal.x, p.normal.y, p.normal.z, -p.constant
    ));
    return new T.ShaderMaterial({
        name: "Brilliant studio cut",

        uniforms: {

            facets: {value: facets},

            gemColor: {
                value: new T.Color(
                    options.color ?? 0xffffff
                )
            },

            gemAbsorption: {
                value: new T.Color(
                    options.absorption ?? 0xffffff
                )
            },

            gemIOR: {
                value: options.ior ?? 2.417
            },

            gemDispersion: {
                value: options.dispersion ?? 1.0
            },

            gemDensity: {
                value: options.density ?? 0.0
            },

            diamondHDR: diamondEnvironment,

            hasHDR: environmentReady

        },
        defines: { FACETS: facets.length },
        vertexShader: `
            varying vec3 localPoint, localNormal, eye;
            void main(){
                localPoint = position;
                localNormal = normal;
                vec4 view = modelViewMatrix * vec4(position,1.);
                eye = (-view.xyz) * mat3(modelViewMatrix);
                gl_Position = projectionMatrix * view;
            }`,
        fragmentShader: `
            varying vec3 localPoint, localNormal, eye;
            uniform vec4 facets[FACETS];
            uniform mat4 modelMatrix;
            
            uniform vec3 gemColor;
            uniform vec3 gemAbsorption;
            uniform float gemIOR;
            uniform float gemDispersion;
            uniform float gemDensity;
            
            uniform sampler2D diamondHDR;
            
            uniform bool hasHDR;
            
            vec3 sampleDiamondHDR(vec3 direction){
            
                vec3 d = normalize(direction);
            
                float angle = -0.78539816;
            
                float c = cos(angle);
                float s = sin(angle);
            
                d = vec3(
                    c * d.x + s * d.z,
                    d.y,
                    -s * d.x + c * d.z
                );
            
                vec2 uv = vec2(
            
                    atan(d.z, d.x) * 0.15915494 + 0.5,
            
                    asin(clamp(d.y, -1.0, 1.0))
                    * 0.31830989 + 0.5
            
                );
            
                return texture2D(diamondHDR, uv).rgb;
            
            }
            // Virtual studio panels. No scene texture or external HDR file.
            vec3 lightRig(vec3 ray){
            
                vec3 d = normalize(mat3(modelMatrix) * ray);
            
                vec3 light = vec3(.03, .012, .10);
            
                float key = smoothstep(
                    .25, .65, abs(d.y)
                );
            
                float strip1 = 1.0 - smoothstep(
                    .035, .085,
                    abs(d.x + .35 * d.z)
                );
            
                float strip2 = 1.0 - smoothstep(
                    .025, .065,
                    abs(d.y - .42 * d.x)
                );
            
                float rim = pow(
                    max(0., dot(
                        d, normalize(vec3(-.65,.35,.72))
                    )), 180.
                );
            
                float sparkle = pow(
                    max(0., dot(
                        d, normalize(vec3(.45,.67,.58))
                    )), 450.
                );
            
                float fire = pow(
                    max(0., dot(
                        d, normalize(vec3(.72,-.28,.62))
                    )), 320.
                );
            
                light += key * vec3(.85,.91,1.0);
                light += strip1 * vec3(2.6,2.7,3.0);
                light += strip2 * vec3(1.8,1.75,1.6);
            
                light += rim * vec3(4.,4.5,5.);
                light += sparkle * vec3(12.,12.,12.);
                light += fire * vec3(5.,4.2,3.2);
                
                // Precision diamond highlights
                
                float flash1 = pow(
                    max(0.0, dot(
                        d, normalize(vec3(-.32, .78, .52))
                    )),
                    850.0
                );
                
                float flash2 = pow(
                    max(0.0, dot(
                        d, normalize(vec3(.67, .42, .61))
                    )),
                    950.0
                );
                
                float flash3 = pow(
                    max(0.0, dot(
                        d, normalize(vec3(-.72, -.25, .65))
                    )),
                    720.0
                );
                
                // White brilliance
                
                light += flash1 * vec3(18.0, 19.0, 21.0);
                light += flash2 * vec3(22.0, 21.0, 19.0);
                light += flash3 * vec3(16.0, 17.0, 20.0);
                
                // Secondary jewellery reflections
                
                float softbox = pow(
                    max(0.0, dot(
                        d, normalize(vec3(.12, .92, -.38))
                    )),
                    65.0
                );
                
                light += softbox * vec3(1.2, 1.25, 1.4);
                if(hasHDR){
                
                    vec3 naturalReflection =
                        sampleDiamondHDR(d);
                
                    naturalReflection = min(
                        naturalReflection,
                        vec3(6.0)
                    );
                
                    light = mix(
                
                        light,
                
                        naturalReflection * 0.85,
                
                        0.32
                
                    );
                
                }
                return light;
            }
            void main(){
                vec3 n = normalize(localNormal);
                vec3 incident = -normalize(eye);
                float ior = gemIOR;

                float opticalDistance = 0.0;
                vec3 ray = refract(incident,n,1./ior);
                vec3 origin = localPoint;
                vec3 inside = vec3(.28,.31,.36);
                for(int bounce=0;bounce<7;bounce++){
                    float best = 1e5;
                    vec3 normalHit = vec3(0.);
                    for(int i=0;i<FACETS;i++){
                        vec4 f = facets[i];
                        float den = dot(ray,f.xyz);
                        if(den <= .00001) continue;
                        float dist = (f.w-dot(origin,f.xyz))/den;
                        if(dist > .00001 && dist < best){
                            best = dist;
                            normalHit = f.xyz;
                        }
                    }
                    if(best > 1e4) break;
                    origin += ray * best;
                    opticalDistance += best;
                    vec3 outRay = refract(ray,-normalHit,ior);
                    if(dot(outRay,outRay) > .1){
                        inside = lightRig(outRay);
                        vec3 red = refract(
                            ray, -normalHit,  ior - .022 * gemDispersion
                        );
                        
                        vec3 blue = refract(
                            ray, -normalHit,  ior + .028 * gemDispersion
                        );
                        if(dot(red,red)>.1) inside.r = lightRig(red).r;
                        if(dot(blue,blue)>.1) inside.b = lightRig(blue).b;
                        break;
                    }
                    ray = reflect(ray,normalHit);
                }
                // Gemstone colour absorption
                
                vec3 absorption = pow(
                
                    max(gemAbsorption, vec3(0.001)),
                
                    vec3(opticalDistance * gemDensity)
                
                );
                inside *= absorption;
                
                inside *= gemColor;
                
                // Dynamic Fresnel reflection
                
                float f0 = (ior - 1.0) / (ior + 1.0);
                
                f0 *= f0;
                
                float fresnel = f0 + (1.0 - f0) *
                
                    pow(
                
                        1.0 - clamp(
                            dot(-incident, n),
                            0.0,
                            1.0
                        ),
                
                        5.0
                
                    );
                vec3 result = mix(inside,lightRig(reflect(incident,n)),fresnel);
                
                // Selective diamond brilliance
                
                float brilliance = dot(
                
                    result,
                
                    vec3(0.2126, 0.7152, 0.0722)
                
                );
                
                float diamondGlow = smoothstep(
                
                    1.35,
                
                    4.50,
                
                    brilliance
                
                );
                
                gl_FragColor = vec4(
                
                    result,
                
                    1.0 + diamondGlow
                
                );
                #include <tonemapping_fragment>
                #include <colorspace_fragment>
            }`
    });
}
